import { createClient } from 'npm:@supabase/supabase-js@2'
import nodemailer from 'npm:nodemailer@6.9.16'
import { handle } from './core.ts'
import type { Caller, Deps } from './core.ts'
import type { Context } from './templates.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
})

const gmailUser = Deno.env.get('GMAIL_USER') ?? ''
const gmailPassword = Deno.env.get('GMAIL_APP_PASSWORD') ?? ''
const fromName = Deno.env.get('MAIL_FROM_NAME') ?? 'Casa Feliz @ Fame'
const siteUrl = (Deno.env.get('SITE_URL') ?? 'http://localhost:5173').replace(/\/+$/, '')

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  auth: { user: gmailUser, pass: gmailPassword },
})

const deps: Deps = {
  siteUrl,
  brand: fromName,

  async getCaller(jwt) {
    const { data } = await admin.auth.getUser(jwt)
    if (!data.user) return null
    const { data: profile } = await admin
      .from('profiles')
      .select('id, email, role, is_active')
      .eq('id', data.user.id)
      .maybeSingle()
    return (profile as Caller | null) ?? null
  },

  async loadContext(bookingId) {
    const { data: booking } = await admin
      .from('bookings')
      .select('id, reference, guest_id, property_id, check_in, check_out, guest_count, nights, total_amount, payment_method, payment_status, status')
      .eq('id', bookingId)
      .maybeSingle()
    if (!booking) return null

    const [guest, property, payments, refund, cancellation, hosts] = await Promise.all([
      admin.from('profiles').select('email, full_name').eq('id', booking.guest_id).single(),
      admin
        .from('properties')
        .select('name, address, contact_email, contact_phone, checkin_time, checkout_time, checkin_instructions')
        .eq('id', booking.property_id)
        .single(),
      admin
        .from('payments')
        .select('id, status, amount, provider, reference_number, rejection_reason, submitted_at')
        .eq('booking_id', bookingId),
      admin
        .from('refund_requests')
        .select('status, amount, refund_provider, reference_number, notes')
        .eq('booking_id', bookingId)
        .maybeSingle(),
      admin.from('cancellation_records').select('reason').eq('booking_id', bookingId).maybeSingle(),
      admin.from('profiles').select('email').eq('role', 'superhost').eq('is_active', true),
    ])

    if (!guest.data || !property.data) return null
    const hostEmails = property.data.contact_email
      ? [property.data.contact_email as string]
      : (hosts.data ?? []).map((row) => row.email as string)

    return {
      booking,
      guest: guest.data,
      property: property.data,
      payments: payments.data ?? [],
      refund: refund.data ?? null,
      cancellationReason: (cancellation.data?.reason as string | null | undefined) ?? null,
      hostEmails,
    } as unknown as Context
  },

  async claim(bookingId, key, recipient) {
    const { data, error } = await admin
      .from('email_logs')
      .insert({ booking_id: bookingId, recipient, event: key, status: 'sent' })
      .select('id')
      .single()
    if (error) {
      if (error.code === '23505') return null
      throw new Error('Could not record the email')
    }
    return data.id as string
  },

  async markFailed(logId, error) {
    await admin.from('email_logs').update({ status: 'failed', error: error.slice(0, 300) }).eq('id', logId)
  },

  async send(message) {
    await transporter.sendMail({
      from: `"${fromName}" <${gmailUser}>`,
      to: message.to,
      subject: message.subject,
      html: message.html,
      text: message.text,
    })
  },
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  if (!gmailUser || !gmailPassword) return json({ error: 'Email is not configured yet.' }, 503)

  let payload: { event?: unknown; booking_id?: unknown; payment_id?: unknown }
  try {
    payload = await req.json()
  } catch {
    return json({ error: 'Invalid request' }, 400)
  }

  const header = req.headers.get('Authorization') ?? ''
  const jwt = header.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : null

  try {
    const result = await handle(payload, jwt, deps)
    return json(result.body, result.status)
  } catch {
    return json({ error: 'Something went wrong' }, 500)
  }
})
