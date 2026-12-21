import { Globe, MessageCircle, Music2 } from 'lucide-react'
import type { SocialKey } from '../lib/socialLinks'

export default function SocialIcon({ name, className = 'h-5 w-5' }: { name: SocialKey; className?: string }) {
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    'aria-hidden': true,
  }

  if (name === 'facebook') {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="9.5" />
        <path d="M13.5 20v-7h2.3l.4-2.7h-2.7V8.6c0-.8.3-1.3 1.4-1.3h1.4V4.9c-.3 0-1.1-.1-2-.1-2.1 0-3.4 1.2-3.4 3.5v2H8.7V13h2.2v7" />
      </svg>
    )
  }
  if (name === 'instagram') {
    return (
      <svg {...common}>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.2" cy="6.8" r="0.8" fill="currentColor" stroke="none" />
      </svg>
    )
  }
  if (name === 'youtube') {
    return (
      <svg {...common}>
        <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
        <path d="M10 9.5v5l4.5-2.5z" fill="currentColor" />
      </svg>
    )
  }
  if (name === 'x') {
    return (
      <svg {...common}>
        <path d="M4.5 4.5l15 15M19.5 4.5l-15 15" />
      </svg>
    )
  }
  if (name === 'tiktok') return <Music2 className={className} aria-hidden="true" />
  if (name === 'messenger') return <MessageCircle className={className} aria-hidden="true" />
  return <Globe className={className} aria-hidden="true" />
}
