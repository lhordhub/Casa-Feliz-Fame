import { useId } from 'react'
import type { TextareaHTMLAttributes } from 'react'

interface TextAreaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {
  label: string
  hint?: string
}

export default function TextArea({ label, hint, className = '', ...props }: TextAreaProps) {
  const id = useId()

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <textarea
        id={id}
        rows={4}
        className={`w-full rounded-xl border border-champagne bg-white/70 px-4 py-3 text-sm placeholder:text-charcoal/40 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-sage ${className}`}
        {...props}
      />
      {hint && <p className="mt-1.5 text-xs text-charcoal/60">{hint}</p>}
    </div>
  )
}
