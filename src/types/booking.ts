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
}

export interface GuestContact {
  full_name: string | null
  email: string
  phone: string | null
}

export interface StaffBooking extends Booking {
  profiles: GuestContact | null
}
