import type { BookingStatus, PaymentStatus } from '../types/booking'

const STATUS: Record<BookingStatus, { label: string; style: string }> = {
  pending: { label: 'Pending approval', style: 'bg-champagne/60 text-charcoal' },
  approved: { label: 'Approved', style: 'bg-eucalyptus text-charcoal' },
  rejected: { label: 'Rejected', style: 'bg-red-100 text-red-800' },
  cancelled: { label: 'Cancelled', style: 'bg-charcoal/10 text-charcoal/70' },
  checked_in: { label: 'Checked in', style: 'bg-sage/50 text-charcoal' },
  completed: { label: 'Completed', style: 'bg-charcoal/10 text-charcoal/70' },
}

const PAYMENT: Record<PaymentStatus, { label: string; style: string }> = {
  unpaid: { label: 'Unpaid', style: 'bg-white text-charcoal/70 ring-1 ring-champagne' },
  submitted: { label: 'Proof submitted', style: 'bg-champagne/60 text-charcoal' },
  paid: { label: 'Paid', style: 'bg-eucalyptus text-charcoal' },
  rejected: { label: 'Payment rejected', style: 'bg-red-100 text-red-800' },
}

const base = 'inline-flex items-center rounded-full px-3 py-1 text-xs font-medium'

export function StatusBadge({ status }: { status: BookingStatus }) {
  return <span className={`${base} ${STATUS[status].style}`}>{STATUS[status].label}</span>
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return <span className={`${base} ${PAYMENT[status].style}`}>{PAYMENT[status].label}</span>
}
