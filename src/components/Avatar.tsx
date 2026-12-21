import { useState } from 'react'
import { avatarUrl } from '../services/avatarService'
import { initialOf, toneOf } from '../lib/avatar'
import type { AvatarSubject } from '../lib/avatar'

interface AvatarProps {
  subject: AvatarSubject | null | undefined
  size?: number
  className?: string
}

export default function Avatar({ subject, size = 40, className = '' }: AvatarProps) {
  const [failedPath, setFailedPath] = useState<string | null>(null)
  const path = subject?.avatar_path ?? null
  const initial = initialOf(subject ?? {})
  const showImage = Boolean(path) && failedPath !== path

  return (
    <span
      className={`relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full font-display font-semibold ${
        showImage ? 'bg-champagne/40' : toneOf(initial)
      } ${className}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.46) }}
    >
      {showImage && path ? (
        <img
          src={avatarUrl(path)}
          alt=""
          width={size}
          height={size}
          draggable={false}
          onError={() => setFailedPath(path)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{initial}</span>
      )}
    </span>
  )
}
