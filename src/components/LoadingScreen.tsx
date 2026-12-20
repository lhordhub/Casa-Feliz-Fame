import { Loader2 } from 'lucide-react'

export default function LoadingScreen({ message = 'Loading...' }: { message?: string }) {
  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center gap-3 bg-ivory text-charcoal/70"
      role="status"
      aria-live="polite"
    >
      <Loader2 className="h-7 w-7 animate-spin text-sage" aria-hidden="true" />
      <p className="text-sm">{message}</p>
    </div>
  )
}
