export interface Message {
  subject: string
  heading: string
  paragraphs: string[]
  details?: [string, string][]
  cta?: { label: string; url: string }
}

export interface BookingRow {
  id: string
  reference: string
  guest_id: string
  check_in: string
  check_out: string
  guest_count: number
  nights: number
  total_amount: number
  payment_method: 'onsite' | 'online'
  payment_status: 'unpaid' | 'submitted' | 'paid' | 'rejected'
  status: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'checked_in' | 'completed'
}

export interface PaymentRow {
  id: string
  status: 'submitted' | 'verified' | 'rejected'
  amount: number
  provider: string | null
  reference_number: string | null
  rejection_reason: string | null
  submitted_at: string
}

export interface RefundRow {
  status: 'requested' | 'processing' | 'completed' | 'declined'
  amount: number
  refund_provider: string
  reference_number: string | null
  notes: string | null
}

export interface Context {
  booking: BookingRow
  guest: { email: string; full_name: string | null }
  property: {
    name: string
    address: string
    contact_email: string | null
    contact_phone: string | null
    checkin_time: string
    checkout_time: string
    checkin_instructions: string
  }
  payments: PaymentRow[]
  refund: RefundRow | null
  cancellationReason: string | null
  hostEmails: string[]
}

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function peso(value: number) {
  return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(value)
}

export function day(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-PH', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' })
}

export function clock(time: string) {
  const [hours, minutes] = time.split(':').map(Number)
  return new Date(Date.UTC(2000, 0, 1, hours, minutes)).toLocaleTimeString('en-US', { timeZone: 'UTC', hour: 'numeric', minute: '2-digit' })
}

function stay(ctx: Context): [string, string][] {
  const { booking, property } = ctx
  return [
    ['Booking', booking.reference],
    ['Property', property.name],
    ['Check-in', `${day(booking.check_in)}, from ${clock(property.checkin_time)}`],
    ['Check-out', `${day(booking.check_out)}, by ${clock(property.checkout_time)}`],
    ['Guests', String(booking.guest_count)],
    ['Total', peso(booking.total_amount)],
  ]
}

function firstName(ctx: Context) {
  return (ctx.guest.full_name ?? '').trim().split(/\s+/)[0] || 'there'
}

export function buildMessage(event: string, ctx: Context, siteUrl: string, paymentId?: string): Message {
  const { booking, property } = ctx
  const guestLink = { label: 'View your booking', url: `${siteUrl}/guest/bookings/${booking.id}` }
  const hostLink = { label: 'Open bookings', url: `${siteUrl}/superhost/bookings` }
  const hi = `Hi ${firstName(ctx)},`
  const guestName = ctx.guest.full_name ?? ctx.guest.email
  const payment = ctx.payments.find((item) => item.id === paymentId)

  switch (event) {
    case 'booking_received':
      return {
        subject: `We received your request, ${booking.reference}`,
        heading: 'Reservation requested',
        paragraphs: [
          hi,
          `Thank you for choosing ${property.name}. Your request is waiting for the host to review. We will email you as soon as it is approved.`,
          booking.payment_method === 'online'
            ? 'You chose to pay online. Open your booking to see the payment accounts and upload your proof of payment.'
            : 'You chose to pay onsite. Please settle your payment when you arrive.',
          'You can cancel for free within 24 hours of booking.',
        ],
        details: stay(ctx),
        cta: guestLink,
      }
    case 'host_new_booking':
      return {
        subject: `New booking request ${booking.reference}`,
        heading: 'New booking request',
        paragraphs: [`${guestName} requested ${day(booking.check_in)} to ${day(booking.check_out)}. Review it in your bookings queue.`],
        details: stay(ctx),
        cta: hostLink,
      }
    case 'booking_approved':
      return {
        subject: `Your booking ${booking.reference} is approved`,
        heading: 'Your booking is approved',
        paragraphs: [
          hi,
          'Good news, the host approved your stay.',
          booking.payment_status === 'paid'
            ? 'Your payment is confirmed. Your check-in QR code is ready in your booking.'
            : booking.payment_method === 'online'
              ? 'Please upload your proof of payment so the host can confirm it. Your QR code appears once payment is confirmed.'
              : 'Please pay onsite when you arrive. Your QR code appears once the host records your payment.',
          property.checkin_instructions,
        ].filter(Boolean),
        details: stay(ctx),
        cta: guestLink,
      }
    case 'booking_rejected':
      return {
        subject: `Update on your booking ${booking.reference}`,
        heading: 'We could not accept this booking',
        paragraphs: [
          hi,
          `Unfortunately the host could not accept your request for ${day(booking.check_in)} to ${day(booking.check_out)}. The dates are open again if you would like to try different ones.`,
          property.contact_email ? `Questions? Contact the host at ${property.contact_email}.` : '',
        ].filter(Boolean),
        details: stay(ctx),
        cta: { label: 'See the property', url: `${siteUrl}/property` },
      }
    case 'host_payment_submitted':
      return {
        subject: `Payment proof received for ${booking.reference}`,
        heading: 'Payment proof to verify',
        paragraphs: [`${guestName} uploaded proof of payment${payment?.reference_number ? ` (reference ${payment.reference_number})` : ''}. Please verify it.`],
        details: stay(ctx),
        cta: hostLink,
      }
    case 'payment_verified':
      return {
        subject: `Payment confirmed for ${booking.reference}`,
        heading: 'Payment confirmed',
        paragraphs: [
          hi,
          `We received your payment of ${peso(booking.total_amount)}.`,
          booking.status === 'approved'
            ? 'Your check-in QR code is ready. Open your booking and show it to the host when you arrive.'
            : 'Your QR code appears in your booking once the host approves it.',
        ],
        details: stay(ctx),
        cta: guestLink,
      }
    case 'payment_rejected':
      return {
        subject: `Please resend your payment proof, ${booking.reference}`,
        heading: 'Payment proof not accepted',
        paragraphs: [
          hi,
          `The host could not confirm your payment proof${payment?.rejection_reason ? `: ${payment.rejection_reason}` : '.'}`,
          'Please open your booking and upload a new proof of payment.',
        ],
        details: stay(ctx),
        cta: guestLink,
      }
    case 'booking_cancelled':
      return {
        subject: `Booking ${booking.reference} cancelled`,
        heading: 'Your booking was cancelled',
        paragraphs: [
          hi,
          'Your cancellation is confirmed and the dates were released.',
          ctx.refund ? `Your refund of ${peso(ctx.refund.amount)} was requested. We will email you when it is sent.` : 'No payment was made, so no refund is needed.',
        ],
        details: stay(ctx),
        cta: guestLink,
      }
    case 'host_booking_cancelled':
      return {
        subject: `Booking ${booking.reference} was cancelled`,
        heading: 'A guest cancelled',
        paragraphs: [
          `${guestName} cancelled ${day(booking.check_in)} to ${day(booking.check_out)}.${ctx.cancellationReason ? ` Reason: ${ctx.cancellationReason}` : ''}`,
          ctx.refund ? `A refund of ${peso(ctx.refund.amount)} needs to be processed.` : '',
        ].filter(Boolean),
        details: stay(ctx),
        cta: hostLink,
      }
    case 'refund_requested':
      return {
        subject: `Refund requested for ${booking.reference}`,
        heading: 'Refund requested',
        paragraphs: [hi, `We received your refund request of ${peso(ctx.refund?.amount ?? booking.total_amount)}. The host will process it and email you when it is sent.`],
        details: stay(ctx),
        cta: guestLink,
      }
    case 'refund_completed':
      return {
        subject: `Your refund for ${booking.reference} was sent`,
        heading: 'Refund sent',
        paragraphs: [
          hi,
          `Your refund of ${peso(ctx.refund?.amount ?? booking.total_amount)} was sent to your ${ctx.refund?.refund_provider ?? 'account'}.`,
          ctx.refund?.reference_number ? `Refund reference: ${ctx.refund.reference_number}` : '',
        ].filter(Boolean),
        details: stay(ctx),
        cta: guestLink,
      }
    case 'refund_declined':
      return {
        subject: `Update on your refund for ${booking.reference}`,
        heading: 'Refund not issued',
        paragraphs: [
          hi,
          `The host could not issue this refund${ctx.refund?.notes ? `: ${ctx.refund.notes}` : '.'}`,
          property.contact_email ? `Questions? Contact the host at ${property.contact_email}.` : '',
        ].filter(Boolean),
        details: stay(ctx),
        cta: guestLink,
      }
    default:
      throw new Error('Unknown event')
  }
}

export function testMessage(siteUrl: string): Message {
  return {
    subject: 'Casa Feliz test email',
    heading: 'Email is working',
    paragraphs: ['This is a test message from your Casa Feliz system. Gmail SMTP is set up correctly.'],
    cta: { label: 'Open the site', url: siteUrl },
  }
}

export function renderHtml(message: Message, brand: string) {
  const rows = (message.details ?? [])
    .map(
      ([label, value]) =>
        `<tr><td style="padding:6px 0;color:#6b716d;font-size:14px;width:38%">${escapeHtml(label)}</td><td style="padding:6px 0;font-size:14px;font-weight:600">${escapeHtml(value)}</td></tr>`,
    )
    .join('')
  const paragraphs = message.paragraphs
    .map((text) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6">${escapeHtml(text)}</p>`)
    .join('')
  const cta = message.cta
    ? `<p style="margin:24px 0 0"><a href="${escapeHtml(message.cta.url)}" style="display:inline-block;background:#343A36;color:#F7F4EC;text-decoration:none;padding:12px 22px;border-radius:12px;font-size:14px;font-weight:600">${escapeHtml(message.cta.label)}</a></p>`
    : ''

  return `<!doctype html><html><body style="margin:0;background:#F7F4EC;font-family:Arial,Helvetica,sans-serif;color:#343A36"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 12px"><table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#ffffff;border:1px solid #D8C3A5;border-radius:20px"><tr><td style="padding:28px 28px 8px"><p style="margin:0 0 18px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#6b716d">${escapeHtml(brand)}</p><h1 style="margin:0 0 18px;font-size:26px;font-family:Georgia,serif">${escapeHtml(message.heading)}</h1>${paragraphs}${rows ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px;border-top:1px solid #D8C3A5">${rows}</table>` : ''}${cta}</td></tr><tr><td style="padding:20px 28px 28px;font-size:12px;color:#6b716d">This message was sent by ${escapeHtml(brand)}.</td></tr></table></td></tr></table></body></html>`
}

export function renderText(message: Message) {
  const details = (message.details ?? []).map(([label, value]) => `${label}: ${value}`).join('\n')
  return [message.heading, '', ...message.paragraphs, details ? `\n${details}` : '', message.cta ? `\n${message.cta.label}: ${message.cta.url}` : '']
    .join('\n')
    .trim()
}
