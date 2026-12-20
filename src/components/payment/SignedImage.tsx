import { useCallback } from 'react'
import { useAsync } from '../../hooks/useAsync'
import { signedUrl } from '../../services/paymentService'

export default function SignedImage({
  bucket,
  path,
  alt,
  className = '',
}: {
  bucket: 'payment-qr' | 'payment-proofs'
  path: string
  alt: string
  className?: string
}) {
  const load = useCallback(() => signedUrl(bucket, path), [bucket, path])
  const state = useAsync(load)

  if (state.status === 'loading') {
    return <div className={`animate-pulse rounded-xl bg-champagne/40 ${className}`} role="status" aria-label="Loading image" />
  }
  if (state.status === 'error') {
    return <p className="text-sm text-red-700">Could not load the image.</p>
  }

  const isPdf = path.toLowerCase().endsWith('.pdf')
  if (isPdf) {
    return (
      <a
        href={state.data}
        target="_blank"
        rel="noreferrer"
        className="inline-flex rounded-xl border border-champagne px-4 py-2 text-sm font-medium hover:bg-champagne/30"
      >
        Open PDF proof
      </a>
    )
  }

  return <img src={state.data} alt={alt} className={`rounded-xl object-contain ${className}`} />
}
