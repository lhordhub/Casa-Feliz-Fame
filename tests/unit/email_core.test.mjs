import { handle } from '../../supabase/functions/send-email/core.ts'
import { buildMessage, renderHtml } from '../../supabase/functions/send-email/templates.ts'

const G = '11111111-1111-4111-8111-111111111111'
const S = '22222222-2222-4222-8222-222222222222'
const B = '33333333-3333-4333-8333-333333333333'
const P = '44444444-4444-4444-8444-444444444444'
let pass = 0, fail = 0
const ok = (n, c, e = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n} ${e}`) }

const base = () => ({
  booking: { id: B, reference: 'CF-1', guest_id: G, check_in: '2027-01-10', check_out: '2027-01-12', guest_count: 2, nights: 2, total_amount: 5400, payment_method: 'online', payment_status: 'unpaid', status: 'pending' },
  guest: { email: 'guest@x.com', full_name: 'Gia <script>alert(1)</script> Guest' },
  property: { name: 'Casa Feliz @ Fame', address: 'Fame', contact_email: null, contact_phone: null, checkin_time: '14:00:00', checkout_time: '11:00:00', checkin_instructions: 'Gate code 1234' },
  payments: [], refund: null, cancellationReason: null, hostEmails: ['host@x.com'],
})
function mkDeps(ctx, callers = {}) {
  const sent = [], logs = new Map(), failed = []
  return {
    sent, logs, failed,
    siteUrl: 'https://site.test', brand: 'Casa Feliz @ Fame',
    getCaller: async (jwt) => callers[jwt] ?? null,
    loadContext: async (id) => (id === B ? ctx : null),
    claim: async (booking, key, to) => { const k = `${booking}|${key}`; if (key.startsWith('test:') === false && logs.has(k)) return null; logs.set(k, to); return `log-${logs.size}` },
    markFailed: async (id, e) => { failed.push([id, e]) },
    send: async (m) => { if (mkDeps.failNext) { mkDeps.failNext = false; throw new Error('SMTP down') } sent.push(m) },
  }
}
const callers = { guestJwt: { id: G, role: 'guest', email: 'guest@x.com', is_active: true }, hostJwt: { id: S, role: 'superhost', email: 'host@x.com', is_active: true }, coJwt: { id: 'c', role: 'co_host', email: 'c@x.com', is_active: true }, otherJwt: { id: 'o', role: 'guest', email: 'o@x.com', is_active: true }, offJwt: { id: S, role: 'co_host', email: 'x@x.com', is_active: false } }

{
  const d = mkDeps(base(), callers)
  let r = await handle({ event: 'booking_received', booking_id: B }, null, d)
  ok('no jwt -> 401', r.status === 401)
  r = await handle({ event: 'booking_received', booking_id: B }, 'bad', d)
  ok('unknown token -> 401', r.status === 401)
  r = await handle({ event: 'booking_received', booking_id: B }, 'offJwt', d)
  ok('inactive caller -> 401', r.status === 401)
  r = await handle({ event: 'evil', booking_id: B }, 'guestJwt', d)
  ok('unknown event -> 400', r.status === 400)
  r = await handle({ event: 'booking_received', booking_id: 'nope' }, 'guestJwt', d)
  ok('bad booking id -> 400', r.status === 400)
  r = await handle({ event: 'booking_received', booking_id: '99999999-9999-4999-8999-999999999999' }, 'guestJwt', d)
  ok('missing booking -> 404', r.status === 404)
  r = await handle({ event: 'booking_received', booking_id: B }, 'otherJwt', d)
  ok('other guest cannot trigger owner event -> 403', r.status === 403)
  r = await handle({ event: 'booking_approved', booking_id: B }, 'guestJwt', d)
  ok('guest cannot trigger staff event -> 403', r.status === 403)
  r = await handle({ event: 'booking_received', booking_id: B }, 'hostJwt', d)
  ok('staff cannot trigger guest-owner event -> 403', r.status === 403)
  r = await handle({ event: 'booking_approved', booking_id: B }, 'hostJwt', d)
  ok('approved event on pending booking -> 409, nothing sent', r.status === 409 && d.sent.length === 0)

  r = await handle({ event: 'booking_received', booking_id: B }, 'guestJwt', d)
  ok('guest confirmation sent to guest only', r.status === 200 && d.sent.length === 1 && d.sent[0].to === 'guest@x.com')
    ok('subject and link present', d.sent[0].subject.includes('CF-1') && d.sent[0].html.includes('https://site.test/guest/bookings/' + B))
  r = await handle({ event: 'booking_received', booking_id: B }, 'guestJwt', d)
  ok('repeat is idempotent', r.body.skipped === 'already_sent' && d.sent.length === 1)
  r = await handle({ event: 'host_new_booking', booking_id: B }, 'guestJwt', d)
  ok('host notification goes to host email', r.status === 200 && d.sent[1].to === 'host@x.com')
  ok('html escapes guest name', !d.sent[1].html.includes('<script>') && d.sent[1].html.includes('&lt;script&gt;'))
}

{
  const ctx = base(); ctx.booking.status = 'approved'
  const d = mkDeps(ctx, callers)
  let r = await handle({ event: 'booking_approved', booking_id: B }, 'coJwt', d)
  ok('cohost can trigger approved email', r.status === 200 && d.sent[0].html.includes('Gate code 1234') && d.sent[0].html.includes('upload your proof'))

  ctx.payments = [{ id: P, status: 'rejected', amount: 5400, provider: 'GCash', reference_number: 'R1', rejection_reason: 'Blurry & dark', submitted_at: '2027-01-01T00:00:00Z' }]
  r = await handle({ event: 'payment_rejected', booking_id: B }, 'hostJwt', d)
  ok('payment_rejected needs payment id (409)', r.status === 409)
  r = await handle({ event: 'payment_rejected', booking_id: B, payment_id: P }, 'hostJwt', d)
  ok('payment_rejected sent with reason', r.status === 200 && d.sent[1].html.includes('Blurry &amp; dark'))

  ctx.booking.payment_status = 'paid'
  r = await handle({ event: 'payment_verified', booking_id: B }, 'hostJwt', d)
  ok('payment_verified mentions QR', r.status === 200 && d.sent[2].html.includes('QR code is ready'))

  ctx.booking.status = 'cancelled'; ctx.refund = { status: 'requested', amount: 5400, refund_provider: 'GCash', reference_number: null, notes: null }; ctx.cancellationReason = 'Plans <changed>'
  r = await handle({ event: 'host_booking_cancelled', booking_id: B }, 'guestJwt', d)
  ok('host cancel email mentions refund and escapes reason', r.status === 200 && d.sent[3].html.includes('Plans &lt;changed&gt;') && d.sent[3].html.includes('refund'))
  r = await handle({ event: 'refund_completed', booking_id: B }, 'hostJwt', d)
  ok('refund_completed blocked while requested', r.status === 409)
  ctx.refund = { ...ctx.refund, status: 'completed', reference_number: 'RFND-9' }
  r = await handle({ event: 'refund_completed', booking_id: B }, 'hostJwt', d)
  ok('refund_completed sent with reference', r.status === 200 && d.sent[4].html.includes('RFND-9') && d.sent[4].to === 'guest@x.com')
}

{
  const ctx = base(); ctx.hostEmails = []
  const d = mkDeps(ctx, callers)
  const r = await handle({ event: 'host_new_booking', booking_id: B }, 'guestJwt', d)
  ok('no host recipient -> skipped', r.body.skipped === 'no_recipient')
}

{
  const d = mkDeps(base(), callers)
  mkDeps.failNext = true
  let r = await handle({ event: 'booking_received', booking_id: B }, 'guestJwt', d)
  ok('SMTP failure -> 502 and log marked failed', r.status === 502 && d.failed.length === 1 && d.failed[0][1] === 'SMTP down')
  r = await handle({ event: 'test', booking_id: B }, 'guestJwt', d)
  ok('guest cannot send test', r.status === 403)
  r = await handle({ event: 'test' }, 'hostJwt', d)
  ok('superhost test email goes to own address', r.status === 200 && d.sent.at(-1).to === 'host@x.com' && d.sent.at(-1).subject.includes('test'))
  r = await handle({ event: 'test' }, 'coJwt', d)
  ok('cohost cannot send test', r.status === 403)
}

{
  const events = ['booking_received','host_new_booking','booking_approved','booking_rejected','host_payment_submitted','payment_verified','payment_rejected','booking_cancelled','host_booking_cancelled','refund_requested','refund_completed','refund_declined']
  const ctx = base(); ctx.refund = { status: 'completed', amount: 1, refund_provider: 'GCash', reference_number: 'x', notes: 'n' }; ctx.payments = [{ id: P, status: 'rejected', amount: 1, provider: 'g', reference_number: 'r', rejection_reason: 'z', submitted_at: 'x' }]
  let allOk = true
  for (const e of events) { try { const m = buildMessage(e, ctx, 'https://s.test', P); if (!m.subject || !renderHtml(m, 'B').includes('<html')) allOk = false } catch { allOk = false } }
  ok('every event renders a message', allOk)
}
console.log(fail === 0 ? `ALL PASS (${pass})` : `${fail} FAILED`)
