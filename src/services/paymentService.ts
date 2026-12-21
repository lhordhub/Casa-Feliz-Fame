import { supabase } from '../lib/supabase'
import { notify } from './emailService'
import type { StaffBooking } from '../types/booking'
import type { PaymentAccount } from '../types/payment'

const MAX_FILE_BYTES = 5 * 1024 * 1024
const ALLOWED: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
}

const ACCOUNT_COLUMNS = 'id, provider, account_name, account_number, qr_path, instructions, is_active, sort_order'

const STAFF_BOOKING_COLUMNS =
  'id, reference, check_in, check_out, guest_count, nights, price_per_night, cleaning_fee, service_fee, total_amount, payment_method, payment_status, status, created_at, approved_at, checked_in_at, checked_out_at, properties(name, timezone, checkin_time, checkout_time), payments(id, method, amount, provider, reference_number, proof_path, status, submitted_at, reviewed_at, rejection_reason), cancellation_records(cancelled_at, reason, was_paid), refund_requests(id, amount, refund_provider, account_name, account_number, status, requested_at, processed_at, reference_number, notes), profiles!bookings_guest_id_fkey(full_name, email, phone)'

const KNOWN_ERRORS = ['22023', '42501', '23505']

function friendly(error: { code?: string; message: string } | null, fallback: string) {
  return error && error.code && KNOWN_ERRORS.includes(error.code) ? error.message : fallback
}

export function validateFile(file: File) {
  if (!ALLOWED[file.type]) return 'Upload a JPG, PNG, WebP or PDF file.'
  if (file.size > MAX_FILE_BYTES) return 'The file must be 5 MB or smaller.'
  return null
}

export async function fetchPaymentAccounts(includeInactive = false): Promise<PaymentAccount[]> {
  let query = supabase.from('payment_accounts').select(ACCOUNT_COLUMNS).order('sort_order').order('created_at')
  if (!includeInactive) query = query.eq('is_active', true)
  const { data, error } = await query
  if (error) throw new Error('Could not load payment accounts. Please try again.')
  return (data ?? []) as PaymentAccount[]
}

export async function signedUrl(bucket: 'payment-qr' | 'payment-proofs', path: string) {
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 120)
  if (error || !data) throw new Error('Could not open the file.')
  return data.signedUrl
}

export async function submitPaymentProof(
  userId: string,
  bookingId: string,
  provider: string,
  referenceNumber: string,
  file: File,
) {
  const invalid = validateFile(file)
  if (invalid) throw new Error(invalid)

  const path = `${userId}/${bookingId}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ALLOWED[file.type]}`
  const upload = await supabase.storage
    .from('payment-proofs')
    .upload(path, file, { contentType: file.type, upsert: false })
  if (upload.error) throw new Error('Could not upload your proof. Please try again.')

  const { error } = await supabase.rpc('submit_payment', {
    p_booking_id: bookingId,
    p_provider: provider,
    p_reference_number: referenceNumber,
    p_proof_path: path,
  })
  if (error) throw new Error(friendly(error, 'Could not submit your payment. Please try again.'))
  notify('host_payment_submitted', bookingId)
}

export async function fetchStaffBookings(): Promise<StaffBooking[]> {
  const { data, error } = await supabase
    .from('bookings')
    .select(STAFF_BOOKING_COLUMNS)
    .order('created_at', { ascending: false })
  if (error) throw new Error('Could not load bookings. Please try again.')
  return (data ?? []) as unknown as StaffBooking[]
}

export async function reviewBooking(bookingId: string, approve: boolean) {
  const { error } = await supabase.rpc('review_booking', { p_booking_id: bookingId, p_approve: approve })
  if (error) throw new Error(friendly(error, 'Could not update the booking. Please try again.'))
  notify(approve ? 'booking_approved' : 'booking_rejected', bookingId)
}

export async function reviewPayment(bookingId: string, paymentId: string, approve: boolean, reason?: string) {
  const { error } = await supabase.rpc('review_payment', {
    p_payment_id: paymentId,
    p_approve: approve,
    p_reason: reason ?? null,
  })
  if (error) throw new Error(friendly(error, 'Could not update the payment. Please try again.'))
  if (approve) notify('payment_verified', bookingId)
  else notify('payment_rejected', bookingId, paymentId)
}

export async function recordOnsitePayment(bookingId: string) {
  const { error } = await supabase.rpc('record_onsite_payment', { p_booking_id: bookingId })
  if (error) throw new Error(friendly(error, 'Could not record the payment. Please try again.'))
  notify('payment_verified', bookingId)
}

export async function processRefund(
  bookingId: string,
  refundId: string,
  status: 'processing' | 'completed' | 'declined',
  referenceNumber?: string,
  notes?: string,
) {
  const { error } = await supabase.rpc('process_refund', {
    p_refund_id: refundId,
    p_status: status,
    p_reference_number: referenceNumber ?? null,
    p_notes: notes ?? null,
  })
  if (error) throw new Error(friendly(error, 'Could not update the refund. Please try again.'))
  if (status === 'completed') notify('refund_completed', bookingId)
  if (status === 'declined') notify('refund_declined', bookingId)
}

export interface AccountInput {
  provider: string
  account_name: string
  account_number: string
  instructions: string
}

export async function saveAccount(input: AccountInput, qrFile: File | null) {
  let qrPath: string | null = null
  if (qrFile) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(qrFile.type)) {
      throw new Error('The QR code must be a JPG, PNG or WebP image.')
    }
    if (qrFile.size > MAX_FILE_BYTES) throw new Error('The QR image must be 5 MB or smaller.')
    qrPath = `qr/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ALLOWED[qrFile.type]}`
    const upload = await supabase.storage
      .from('payment-qr')
      .upload(qrPath, qrFile, { contentType: qrFile.type, upsert: false })
    if (upload.error) throw new Error('Could not upload the QR image. Please try again.')
  }

  const { error } = await supabase.from('payment_accounts').insert({
    provider: input.provider.trim(),
    account_name: input.account_name.trim(),
    account_number: input.account_number.trim(),
    instructions: input.instructions.trim() || null,
    qr_path: qrPath,
  })
  if (error) throw new Error('Could not save the account. Please try again.')
}

export async function setAccountActive(id: string, isActive: boolean) {
  const { error } = await supabase.from('payment_accounts').update({ is_active: isActive }).eq('id', id)
  if (error) throw new Error('Could not update the account. Please try again.')
}

export async function deleteAccount(id: string) {
  const { error } = await supabase.from('payment_accounts').delete().eq('id', id)
  if (error) throw new Error('Could not delete the account. Please try again.')
}
