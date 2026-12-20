import { supabase } from '../lib/supabase'

export interface CheckinPreview {
  can_check_in: boolean
  reason: string | null
  reference: string
  guest_name: string
  guest_email: string
  check_in: string
  check_out: string
  nights: number
  guest_count: number
  status: string
  payment_status: string
}

export interface CheckinResult {
  reference: string
  guest_name: string
  check_in: string
  check_out: string
  guest_count: number
  status: string
}

const KNOWN = ['22023', '42501']

function failure(error: { code?: string; message: string }, fallback: string) {
  return new Error(error.code && KNOWN.includes(error.code) ? error.message : fallback)
}

export async function previewCheckin(token: string): Promise<CheckinPreview> {
  const { data, error } = await supabase.rpc('preview_checkin', { p_token: token })
  if (error || !data) throw failure(error ?? { message: '' }, 'Could not read this QR code. Please try again.')
  return data as CheckinPreview
}

export async function checkInWithToken(token: string): Promise<CheckinResult> {
  const { data, error } = await supabase.rpc('check_in_with_token', { p_token: token })
  if (error || !data) throw failure(error ?? { message: '' }, 'Could not check the guest in. Please try again.')
  return data as CheckinResult
}

export async function checkOutBooking(bookingId: string) {
  const { error } = await supabase.rpc('check_out_booking', { p_booking_id: bookingId })
  if (error) throw failure(error, 'Could not check the guest out. Please try again.')
}
