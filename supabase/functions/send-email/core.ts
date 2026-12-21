import { buildMessage, renderHtml, renderText, testMessage } from './templates.ts'
import type { Context } from './templates.ts'

export type Role = 'guest' | 'superhost' | 'co_host'

export interface Caller {
  id: string
  role: Role
  email: string
  is_active: boolean
}

export interface Outgoing {
  to: string
  subject: string
  html: string
  text: string
}

export interface Deps {
  getCaller: (jwt: string) => Promise<Caller | null>
  loadContext: (bookingId: string) => Promise<Context | null>
  claim: (bookingId: string | null, key: string, recipient: string) => Promise<string | null>
  markFailed: (logId: string, error: string) => Promise<void>
  send: (message: Outgoing) => Promise<void>
  siteUrl: string
  brand: string
}

export interface Result {
  status: number
  body: Record<string, unknown>
}

const OWNER_EVENTS = new Set([
  'booking_received',
  'host_new_booking',
  'host_payment_submitted',
  'booking_cancelled',
  'host_booking_cancelled',
  'refund_requested',
])
const STAFF_EVENTS = new Set([
  'booking_approved',
  'booking_rejected',
  'payment_verified',
  'payment_rejected',
  'refund_completed',
  'refund_declined',
])
const HOST_EVENTS = new Set(['host_new_booking', 'host_payment_submitted', 'host_booking_cancelled'])
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function stateMatches(event: string, ctx: Context, paymentId?: string) {
  const { booking } = ctx
  switch (event) {
    case 'booking_received':
    case 'host_new_booking':
      return true
    case 'host_payment_submitted':
      return booking.payment_method === 'online' && ctx.payments.length > 0
    case 'booking_approved':
      return ['approved', 'checked_in', 'completed'].includes(booking.status)
    case 'booking_rejected':
      return booking.status === 'rejected'
    case 'payment_verified':
      return booking.payment_status === 'paid'
    case 'payment_rejected':
      return ctx.payments.some((payment) => payment.id === paymentId && payment.status === 'rejected')
    case 'booking_cancelled':
    case 'host_booking_cancelled':
      return booking.status === 'cancelled'
    case 'refund_requested':
      return ctx.refund !== null
    case 'refund_completed':
      return ctx.refund?.status === 'completed'
    case 'refund_declined':
      return ctx.refund?.status === 'declined'
    default:
      return false
  }
}

function logKey(event: string, ctx: Context, paymentId?: string) {
  if (event === 'payment_rejected' && paymentId) return `${event}:${paymentId}`
  if (event === 'host_payment_submitted') {
    const latest = [...ctx.payments].sort((a, b) => b.submitted_at.localeCompare(a.submitted_at))[0]
    return latest ? `${event}:${latest.id}` : event
  }
  return event
}

export async function handle(
  input: { event?: unknown; booking_id?: unknown; payment_id?: unknown },
  jwt: string | null,
  deps: Deps,
): Promise<Result> {
  if (!jwt) return { status: 401, body: { error: 'Not signed in' } }
  const caller = await deps.getCaller(jwt)
  if (!caller || !caller.is_active) return { status: 401, body: { error: 'Not signed in' } }

  const event = typeof input.event === 'string' ? input.event : ''

  if (event === 'test') {
    if (caller.role !== 'superhost') return { status: 403, body: { error: 'Not allowed' } }
    const message = testMessage(deps.siteUrl)
    const logId = await deps.claim(null, `test:${Date.now()}`, caller.email)
    if (!logId) return { status: 200, body: { skipped: 'already_sent' } }
    try {
      await deps.send({ to: caller.email, subject: message.subject, html: renderHtml(message, deps.brand), text: renderText(message) })
    } catch (error) {
      await deps.markFailed(logId, error instanceof Error ? error.message : 'Send failed')
      return { status: 502, body: { error: 'The email could not be sent. Check the Gmail settings.' } }
    }
    return { status: 200, body: { sent: true } }
  }

  if (!OWNER_EVENTS.has(event) && !STAFF_EVENTS.has(event)) return { status: 400, body: { error: 'Unknown event' } }
  if (typeof input.booking_id !== 'string' || !UUID.test(input.booking_id)) return { status: 400, body: { error: 'Invalid booking' } }
  const paymentId = typeof input.payment_id === 'string' && UUID.test(input.payment_id) ? input.payment_id : undefined

  const ctx = await deps.loadContext(input.booking_id)
  if (!ctx) return { status: 404, body: { error: 'Booking not found' } }

  const isStaff = caller.role === 'superhost' || caller.role === 'co_host'
  const allowed = OWNER_EVENTS.has(event) ? caller.id === ctx.booking.guest_id : isStaff
  if (!allowed) return { status: 403, body: { error: 'Not allowed' } }

  if (!stateMatches(event, ctx, paymentId)) return { status: 409, body: { skipped: 'state_mismatch' } }

  const recipients = HOST_EVENTS.has(event) ? ctx.hostEmails : [ctx.guest.email]
  if (recipients.length === 0) return { status: 200, body: { skipped: 'no_recipient' } }
  const to = recipients.join(', ')

  const key = logKey(event, ctx, paymentId)
  const logId = await deps.claim(ctx.booking.id, key, to)
  if (!logId) return { status: 200, body: { skipped: 'already_sent' } }

  try {
    const message = buildMessage(event, ctx, deps.siteUrl, paymentId)
    await deps.send({ to, subject: message.subject, html: renderHtml(message, deps.brand), text: renderText(message) })
  } catch (error) {
    await deps.markFailed(logId, error instanceof Error ? error.message : 'Send failed')
    return { status: 502, body: { error: 'The email could not be sent.' } }
  }

  return { status: 200, body: { sent: true } }
}
