export type BookingStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'cancelled'
  | 'checked_in'
  | 'completed'

export type PaymentMethod = 'onsite' | 'online'

export type PaymentStatus = 'unpaid' | 'submitted' | 'paid' | 'rejected'

import type { Payment } from './payment'

export type RefundStatus = 'requested' | 'processing' | 'completed' | 'declined'

export interface CancellationRecord {
  cancelled_at: string
  reason: string | null
  was_paid: boolean
}

export interface RefundRequest {
  id: string
  amount: number
  refund_provider: string
  account_name: string
  account_number: string
  status: RefundStatus
  requested_at: string
  processed_at: string | null
  reference_number: string | null
  notes: string | null
}

export interface QrToken {
  token: string
  used_at: string | null
  revoked_at: string | null
}

export interface BookingReview {
  rating: number
  comment: string | null
  created_at: string
}

export interface Quote {
  nights: number
  price_per_night: number
  cleaning_fee: number
  service_fee: number
  total_amount: number
  available: boolean
  reason: string | null
}

export interface BookingProperty {
  name: string
  timezone: string
  checkin_time: string
  checkout_time: string
}

export interface Booking {
  id: string
  reference: string
  check_in: string
  check_out: string
  guest_count: number
  nights: number
  price_per_night: number
  cleaning_fee: number
  service_fee: number
  total_amount: number
  payment_method: PaymentMethod
  payment_status: PaymentStatus
  status: BookingStatus
  created_at: string
  approved_at: string | null
  checked_in_at: string | null
  checked_out_at: string | null
  properties: BookingProperty | null
  payments: Payment[]
  cancellation_records?: CancellationRecord | CancellationRecord[] | null
  refund_requests?: RefundRequest | RefundRequest[] | null
  booking_qr_tokens?: QrToken | QrToken[] | null
  reviews?: BookingReview | BookingReview[] | null
}

export interface GuestContact {
  full_name: string | null
  email: string
  phone: string | null
}

export interface StaffBooking extends Booking {
  profiles: GuestContact | null
}
