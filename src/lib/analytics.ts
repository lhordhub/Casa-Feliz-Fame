import { one } from './relations'
import type { StaffBooking } from '../types/booking'

export interface MonthPoint {
  key: string
  label: string
  value: number
}

export interface Analytics {
  netRevenue: MonthPoint[]
  bookingsCreated: MonthPoint[]
  occupancy: MonthPoint[]
  totals: {
    netRevenue: number
    collected: number
    refunded: number
    bookings: number
    averageBooking: number
    cancellationRate: number
    occupancyThisMonth: number
  }
  byMethod: { online: number; onsite: number }
}

const BOOKED = ['approved', 'checked_in', 'completed']

function monthKey(iso: string, timeZone: string) {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit' }).format(new Date(iso))
  } catch {
    return iso.slice(0, 7)
  }
}

function lastMonths(today: string, count: number) {
  const keys: string[] = []
  let year = Number(today.slice(0, 4))
  let month = Number(today.slice(5, 7))
  for (let index = 0; index < count; index += 1) {
    keys.unshift(`${year}-${String(month).padStart(2, '0')}`)
    month -= 1
    if (month === 0) {
      month = 12
      year -= 1
    }
  }
  return keys
}

function labelFor(key: string) {
  const [year, month] = key.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short' })
}

function daysIn(key: string) {
  const [year, month] = key.split('-').map(Number)
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

function nightKeys(checkIn: string, checkOut: string) {
  const keys: string[] = []
  let cursor = Date.parse(`${checkIn}T00:00:00Z`)
  const end = Date.parse(`${checkOut}T00:00:00Z`)
  let guard = 0
  while (cursor < end && guard < 800) {
    keys.push(new Date(cursor).toISOString().slice(0, 7))
    cursor += 86400000
    guard += 1
  }
  return keys
}

export function computeAnalytics(bookings: StaffBooking[], today: string, timeZone: string): Analytics {
  const keys = lastMonths(today, 12)
  const revenue = new Map(keys.map((key) => [key, 0]))
  const created = new Map(keys.map((key) => [key, 0]))
  const nights = new Map(keys.map((key) => [key, 0]))
  let collected = 0
  let refunded = 0
  let online = 0
  let onsite = 0

  for (const booking of bookings) {
    const createdKey = monthKey(booking.created_at, timeZone)
    if (created.has(createdKey)) created.set(createdKey, (created.get(createdKey) ?? 0) + 1)

    for (const payment of booking.payments) {
      if (payment.status !== 'verified' || !payment.reviewed_at) continue
      const key = monthKey(payment.reviewed_at, timeZone)
      if (!revenue.has(key)) continue
      const amount = Number(payment.amount)
      revenue.set(key, (revenue.get(key) ?? 0) + amount)
      collected += amount
      if (payment.method === 'online') online += amount
      else onsite += amount
    }

    const refund = one(booking.refund_requests)
    if (refund?.status === 'completed' && refund.processed_at) {
      const key = monthKey(refund.processed_at, timeZone)
      if (revenue.has(key)) {
        revenue.set(key, (revenue.get(key) ?? 0) - Number(refund.amount))
        refunded += Number(refund.amount)
      }
    }

    if (BOOKED.includes(booking.status)) {
      for (const key of nightKeys(booking.check_in, booking.check_out)) {
        if (nights.has(key)) nights.set(key, (nights.get(key) ?? 0) + 1)
      }
    }
  }

  const points = (map: Map<string, number>, transform: (key: string, value: number) => number = (_, v) => v) =>
    keys.map((key) => ({ key, label: labelFor(key), value: transform(key, map.get(key) ?? 0) }))

  const occupancy = points(nights, (key, value) => Math.min(100, Math.round((value / daysIn(key)) * 100)))
  const booked = bookings.filter((booking) => BOOKED.includes(booking.status))
  const cancelled = bookings.filter((booking) => booking.status === 'cancelled').length
  const decided = bookings.filter((booking) => booking.status !== 'pending').length

  return {
    netRevenue: points(revenue),
    bookingsCreated: points(created),
    occupancy,
    totals: {
      netRevenue: collected - refunded,
      collected,
      refunded,
      bookings: bookings.length,
      averageBooking: booked.length ? booked.reduce((sum, booking) => sum + Number(booking.total_amount), 0) / booked.length : 0,
      cancellationRate: decided ? Math.round((cancelled / decided) * 100) : 0,
      occupancyThisMonth: occupancy[occupancy.length - 1]?.value ?? 0,
    },
    byMethod: { online, onsite },
  }
}
