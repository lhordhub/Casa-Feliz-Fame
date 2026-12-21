import { supabase } from '../lib/supabase'
import { notify } from './emailService'
import type { Booking, PaymentMethod, Quote } from '../types/booking'

const BOOKING_COLUMNS =
  'id, reference, check_in, check_out, guest_count, nights, price_per_night, cleaning_fee, service_fee, total_amount, payment_method, payment_status, status, created_at, approved_at, checked_in_at, checked_out_at, properties(name, timezone, checkin_time, checkout_time), payments(id, method, amount, provider, reference_number, proof_path, status, submitted_at, reviewed_at, rejection_reason), cancellation_records(cancelled_at, reason, was_paid), refund_requests(id, amount, refund_provider, account_name, account_number, status, requested_at, processed_at, reference_number, notes), booking_qr_tokens(token, used_at, revoked_at), reviews(rating, comment, created_at)'

export async function fetchQuote(checkIn: string, checkOut: string, guests: number): Promise<Quote> {
  const { data, error } = await supabase.rpc('get_booking_quote', {
    p_check_in: checkIn,
    p_check_out: checkOut,
    p_guest_count: guests,
  })

  const row = Array.isArray(data) ? data[0] : data
  if (error || !row) throw new Error('Could not calculate the price right now. Please try again.')

  return {
    nights: Number(row.nights),
    price_per_night: Number(row.price_per_night),
    cleaning_fee: Number(row.cleaning_fee),
    service_fee: Number(row.service_fee),
    total_amount: Number(row.total_amount),
    available: Boolean(row.available),
    reason: row.reason ?? null,
  }
}

export async function createBooking(
  checkIn: string,
  checkOut: string,
  guests: number,
  paymentMethod: PaymentMethod,
): Promise<{ id: string; reference: string }> {
  const { data, error } = await supabase.rpc('create_booking', {
    p_check_in: checkIn,
    p_check_out: checkOut,
    p_guest_count: guests,
    p_payment_method: paymentMethod,
  })

  if (error || !data) {
    const known = ['22023', '23P01', '42501']
    throw new Error(
      error && known.includes(error.code)
        ? error.message
        : 'We could not complete your reservation. Please try again.',
    )
  }

  const row = Array.isArray(data) ? data[0] : data
  notify('booking_received', row.id as string)
  notify('host_new_booking', row.id as string)
  return { id: row.id as string, reference: row.reference as string }
}

export async function fetchMyBookings(): Promise<Booking[]> {
  const { data, error } = await supabase
    .from('bookings')
    .select(BOOKING_COLUMNS)
    .order('created_at', { ascending: false })

  if (error) throw new Error('Could not load your bookings. Please try again.')
  return (data ?? []) as unknown as Booking[]
}

export async function fetchBooking(id: string): Promise<Booking | null> {
  const { data, error } = await supabase
    .from('bookings')
    .select(BOOKING_COLUMNS)
    .eq('id', id)
    .maybeSingle()

  if (error) throw new Error('Could not load this booking. Please try again.')
  return (data as unknown as Booking | null) ?? null
}

export async function updateOwnProfile(userId: string, fullName: string, phone: string) {
  const { error } = await supabase
    .from('profiles')
    .update({ full_name: fullName.trim() || null, phone: phone.trim() || null })
    .eq('id', userId)

  if (error) throw new Error('Could not save your details. Please try again.')
}

export async function cancelBooking(
  bookingId: string,
  reason: string,
  refund: { provider: string; accountName: string; accountNumber: string } | null,
) {
  const { error } = await supabase.rpc('cancel_booking', {
    p_booking_id: bookingId,
    p_reason: reason.trim() || null,
    p_refund_provider: refund?.provider ?? null,
    p_refund_account_name: refund?.accountName ?? null,
    p_refund_account_number: refund?.accountNumber ?? null,
  })

  if (error) {
    const known = ['22023', '42501']
    throw new Error(
      known.includes(error.code) ? error.message : 'We could not cancel your booking. Please try again.',
    )
  }

  notify('booking_cancelled', bookingId)
  notify('host_booking_cancelled', bookingId)
  if (refund) notify('refund_requested', bookingId)
}
