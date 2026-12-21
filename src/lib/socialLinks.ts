export type SocialKey = 'facebook' | 'instagram' | 'tiktok' | 'youtube' | 'x' | 'messenger' | 'website'

export const SOCIAL_PLATFORMS: { key: SocialKey; label: string; placeholder: string }[] = [
  { key: 'facebook', label: 'Facebook', placeholder: 'https://facebook.com/yourpage' },
  { key: 'instagram', label: 'Instagram', placeholder: 'https://instagram.com/youraccount' },
  { key: 'tiktok', label: 'TikTok', placeholder: 'https://tiktok.com/@youraccount' },
  { key: 'youtube', label: 'YouTube', placeholder: 'https://youtube.com/@yourchannel' },
  { key: 'x', label: 'X', placeholder: 'https://x.com/youraccount' },
  { key: 'messenger', label: 'Messenger', placeholder: 'https://m.me/yourpage' },
  { key: 'website', label: 'Website', placeholder: 'https://example.com' },
]

export type SocialLinks = Partial<Record<SocialKey, string>>

export function safeUrl(value: string | null | undefined) {
  if (!value) return null
  try {
    const url = new URL(value.trim())
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null
  } catch {
    return null
  }
}

export function readSocialLinks(raw: unknown): SocialLinks {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const result: SocialLinks = {}
  for (const { key } of SOCIAL_PLATFORMS) {
    const value = safeUrl((raw as Record<string, unknown>)[key] as string | undefined)
    if (value) result[key] = value
  }
  return result
}

export function normalizeUrl(input: string) {
  const text = input.trim()
  if (!text) return ''
  return /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`
}
