import { AlertCircle, CheckCircle2, Info } from 'lucide-react'
import type { ReactNode } from 'react'

type Tone = 'error' | 'success' | 'info'

const tones: Record<Tone, { box: string; icon: typeof Info }> = {
  error: { box: 'border-red-300 bg-red-50 text-red-800', icon: AlertCircle },
  success: { box: 'border-sage bg-eucalyptus/50 text-charcoal', icon: CheckCircle2 },
  info: { box: 'border-champagne bg-champagne/30 text-charcoal', icon: Info },
}

export default function FormAlert({
  tone = 'error',
  children,
}: {
  tone?: Tone
  children: ReactNode
}) {
  const { box, icon: Icon } = tones[tone]

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${box}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div>{children}</div>
    </div>
  )
}
