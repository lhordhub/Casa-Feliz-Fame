import { Image } from 'lucide-react'
import PublicHeader from '../../components/PublicHeader'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-ivory">
      <PublicHeader />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex aspect-[16/9] w-full flex-col items-center justify-center gap-3 rounded-3xl border border-champagne bg-eucalyptus/60 text-charcoal/50">
          <Image className="h-12 w-12" aria-hidden="true" />
          <span className="text-sm">Hero photo placeholder</span>
        </div>
        <h1 className="mt-10 font-display text-5xl font-semibold">Casa Feliz @ Fame</h1>
        <p className="mt-3 max-w-xl text-charcoal/70">
          The public property website is built in the next steps.
        </p>
      </main>
    </div>
  )
}
