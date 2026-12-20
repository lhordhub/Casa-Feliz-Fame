import { formatDateTime, formatPeso } from '../../lib/format'
import type { RefundRequest, RefundStatus as Status } from '../../types/booking'

const LABEL: Record<Status, { text: string; style: string }> = {
  requested: { text: 'Refund requested', style: 'bg-champagne/60' },
  processing: { text: 'Refund processing', style: 'bg-champagne/60' },
  completed: { text: 'Refund sent', style: 'bg-eucalyptus' },
  declined: { text: 'Refund declined', style: 'bg-red-100 text-red-800' },
}

export default function RefundStatus({ refund, timeZone }: { refund: RefundRequest; timeZone: string }) {
  const label = LABEL[refund.status]

  return (
    <div className="rounded-xl border border-champagne bg-ivory p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium">Refund of {formatPeso(refund.amount)}</p>
        <span className={`rounded-full px-3 py-1 text-xs font-medium ${label.style}`}>{label.text}</span>
      </div>
      <p className="mt-2 text-charcoal/70">
        To {refund.refund_provider}, {refund.account_name}, {refund.account_number}
      </p>
      <p className="mt-1 text-xs text-charcoal/55">Requested {formatDateTime(refund.requested_at, timeZone)}</p>
      {refund.status === 'completed' && refund.reference_number && (
        <p className="mt-2">Refund reference: {refund.reference_number}</p>
      )}
      {refund.status === 'declined' && refund.notes && <p className="mt-2">Reason: {refund.notes}</p>}
      {refund.status === 'processing' && (
        <p className="mt-2 text-charcoal/70">The host is sending your refund now.</p>
      )}
    </div>
  )
}
