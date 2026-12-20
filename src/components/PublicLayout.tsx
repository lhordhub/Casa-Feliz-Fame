import type { ReactNode } from 'react'
import PublicHeader from './PublicHeader'
import SiteFooter from './SiteFooter'

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-ivory">
      <PublicHeader />
      <main>{children}</main>
      <SiteFooter />
    </div>
  )
}
