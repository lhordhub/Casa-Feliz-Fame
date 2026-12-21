import { supabase } from '../lib/supabase'
import { readFunctionError } from '../lib/functions'

export type EmailEvent =
  | 'booking_received'
  | 'host_new_booking'
  | 'booking_approved'
  | 'booking_rejected'
  | 'host_payment_submitted'
  | 'payment_verified'
  | 'payment_rejected'
  | 'booking_cancelled'
  | 'host_booking_cancelled'
  | 'refund_requested'
  | 'refund_completed'
  | 'refund_declined'

export function notify(event: EmailEvent, bookingId: string, paymentId?: string) {
  supabase.functions
    .invoke('send-email', { body: { event, booking_id: bookingId, payment_id: paymentId } })
    .then(
      () => undefined,
      () => undefined,
    )
}

export async function sendTestEmail() {
  const { error } = await supabase.functions.invoke('send-email', { body: { event: 'test' } })
  if (error) throw new Error(await readFunctionError(error, 'Could not reach the email service.'))
}

export interface EmailLog {
  id: string
  created_at: string
  recipient: string
  event: string
  status: 'sent' | 'failed'
  error: string | null
}

export async function fetchEmailLogs(): Promise<EmailLog[]> {
  const { data, error } = await supabase
    .from('email_logs')
    .select('id, created_at, recipient, event, status, error')
    .order('created_at', { ascending: false })
    .limit(50)
  if (error) throw new Error('Could not load the email log. Please try again.')
  return (data ?? []) as EmailLog[]
}
