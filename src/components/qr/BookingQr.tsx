import { useCallback } from 'react'
import QRCode from 'qrcode'
import { useAsync } from '../../hooks/useAsync'
import { encodeToken } from '../../lib/qr'

export default function BookingQr({ token }: { token: string }) {
  const load = useCallback(
    () => QRCode.toDataURL(encodeToken(token), { width: 360, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#343A36', light: '#FFFFFF' } }),
    [token],
  )
  const state = useAsync(load)

  if (state.status === 'loading') return <div className="h-60 w-60 animate-pulse rounded-2xl bg-champagne/40" role="status" aria-label="Generating QR code" />
  if (state.status === 'error') return <p className="text-sm text-red-700">Could not generate the QR code.</p>

  return <img src={state.data} alt="Check-in QR code" className="h-60 w-60 rounded-2xl border border-champagne bg-white p-2" />
}
