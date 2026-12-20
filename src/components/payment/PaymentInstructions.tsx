import { useCallback } from 'react'
import { useAsync } from '../../hooks/useAsync'
import { fetchPaymentAccounts } from '../../services/paymentService'
import SignedImage from './SignedImage'

export default function PaymentInstructions() {
  const load = useCallback(() => fetchPaymentAccounts(false), [])
  const state = useAsync(load)

  if (state.status === 'loading') return <p className="text-sm text-charcoal/60">Loading payment details...</p>
  if (state.status === 'error') return <p className="text-sm text-red-700">{state.message}</p>
  if (state.data.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-champagne p-4 text-sm text-charcoal/70">
        The host has not added payment details yet. Please check back soon or contact the host.
      </p>
    )
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {state.data.map((account) => (
        <li key={account.id} className="rounded-2xl border border-champagne bg-white/70 p-4">
          <p className="font-semibold">{account.provider}</p>
          <p className="mt-1 text-sm">{account.account_name}</p>
          <p className="text-sm font-medium tracking-wide">{account.account_number}</p>
          {account.instructions && <p className="mt-2 text-sm text-charcoal/70">{account.instructions}</p>}
          {account.qr_path && (
            <SignedImage
              bucket="payment-qr"
              path={account.qr_path}
              alt={`${account.provider} QR code`}
              className="mt-3 h-52 w-52"
            />
          )}
        </li>
      ))}
    </ul>
  )
}
