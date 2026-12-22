import { supabase } from '../lib/supabase'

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
