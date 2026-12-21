import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { readSocialLinks } from '../lib/socialLinks'
import type { SocialLinks } from '../lib/socialLinks'

export interface SiteContact {
  email: string | null
  phone: string | null
  address: string
  links: SocialLinks
}

export function useSiteContact() {
  const [contact, setContact] = useState<SiteContact | null>(null)

  useEffect(() => {
    let cancelled = false
    supabase
      .from('properties')
      .select('*')
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled || !data) return
        setContact({
          email: (data.contact_email as string | null) || null,
          phone: (data.contact_phone as string | null) || null,
          address: (data.address as string | null) ?? '',
          links: readSocialLinks(data.social_links),
        })
      })
    return () => {
      cancelled = true
    }
  }, [])

  return contact
}
