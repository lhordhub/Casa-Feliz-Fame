import { Loader2 } from 'lucide-react'
import FormAlert from '../ui/FormAlert'
import Button from '../ui/Button'

export function PropertyLoading() {
  return (
    <div
      className="flex flex-col items-center justify-center gap-3 py-32 text-charcoal/60"
      role="status"
      aria-live="polite"
    >
      <Loader2 className="h-7 w-7 animate-spin text-sage" aria-hidden="true" />
      <p className="text-sm">Loading property...</p>
    </div>
  )
}

export function PropertyError({ message }: { message: string }) {
  return (
    <div className="mx-auto max-w-lg space-y-4 px-4 py-24">
      <FormAlert>{message}</FormAlert>
      <Button variant="secondary" onClick={() => window.location.reload()}>
        Try again
      </Button>
    </div>
  )
}
