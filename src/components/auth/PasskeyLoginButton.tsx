import { useState } from 'react'
import { Fingerprint } from 'lucide-react'
import { passkeysSupported, signInWithPasskey } from '../../lib/passkey'
import Button from '../ui/Button'

export default function PasskeyLoginButton({ onError }: { onError: (message: string) => void }) {
  const [loading, setLoading] = useState(false)

  if (!passkeysSupported()) return null

  async function handleClick() {
    setLoading(true)
    try {
      await signInWithPasskey()
    } catch (error) {
      onError((error as Error).message)
      setLoading(false)
    }
  }

  return (
    <Button type="button" variant="secondary" loading={loading} onClick={handleClick} className="w-full">
      {!loading && <Fingerprint className="h-5 w-5" aria-hidden="true" />}
      Sign in with fingerprint or passkey
    </Button>
  )
}
