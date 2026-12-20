import {
  browserSupportsWebAuthn,
  startAuthentication,
  startRegistration,
} from '@simplewebauthn/browser'
import { supabase } from './supabase'

export function passkeysSupported() {
  return browserSupportsWebAuthn()
}

async function readFunctionError(error: unknown, fallback: string) {
  const response = (error as { context?: Response } | null)?.context
  if (response) {
    try {
      const body = await response.json()
      if (body?.error) return String(body.error)
    } catch {
      return fallback
    }
  }
  return fallback
}

function describeBrowserError(error: unknown, fallback: string) {
  const name = (error as { name?: string } | null)?.name
  if (name === 'NotAllowedError' || name === 'AbortError') {
    return 'The passkey prompt was cancelled or timed out.'
  }
  if (name === 'InvalidStateError') {
    return 'This device already has a passkey for your account.'
  }
  return error instanceof Error && error.message ? error.message : fallback
}

export async function signInWithPasskey() {
  try {
    const { data: start, error: startError } = await supabase.functions.invoke('passkey', {
      body: { action: 'login-options' },
    })
    if (startError || !start?.options) {
      throw new Error(await readFunctionError(startError, 'Could not start passkey sign-in.'))
    }

    const response = await startAuthentication({ optionsJSON: start.options })

    const { data: result, error: verifyError } = await supabase.functions.invoke('passkey', {
      body: { action: 'login-verify', challenge_id: start.challenge_id, response },
    })
    if (verifyError || !result?.token_hash) {
      throw new Error(await readFunctionError(verifyError, 'Passkey sign-in failed.'))
    }

    const { error } = await supabase.auth.verifyOtp({
      token_hash: result.token_hash,
      type: 'magiclink',
    })
    if (error) throw new Error(error.message)
  } catch (error) {
    throw new Error(describeBrowserError(error, 'Passkey sign-in failed.'))
  }
}

export async function registerPasskey() {
  try {
    const { data: start, error: startError } = await supabase.functions.invoke('passkey', {
      body: { action: 'register-options' },
    })
    if (startError || !start?.options) {
      throw new Error(await readFunctionError(startError, 'Could not start passkey setup.'))
    }

    const response = await startRegistration({ optionsJSON: start.options })

    const { error: verifyError } = await supabase.functions.invoke('passkey', {
      body: { action: 'register-verify', challenge_id: start.challenge_id, response },
    })
    if (verifyError) {
      throw new Error(await readFunctionError(verifyError, 'Passkey could not be saved.'))
    }
  } catch (error) {
    throw new Error(describeBrowserError(error, 'Passkey setup failed.'))
  }
}
