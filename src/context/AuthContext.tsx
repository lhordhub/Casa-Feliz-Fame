import { useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { passkeysSupported } from '../lib/passkey'
import { supabase } from '../lib/supabase'
import type { Profile } from '../types/auth'
import { AuthContext } from './auth-context'

const BASE_COLUMNS = 'id, email, username, full_name, phone, role, is_active'
const PROFILE_COLUMNS = `${BASE_COLUMNS}, avatar_path`

interface ProfileState {
  userId: string
  profile: Profile | null
  hasPasskey: boolean
}

interface ProfileResult {
  profile: Profile | null
  hasPasskey: boolean
  notice: string | null
  signOut: boolean
}

async function fetchProfile(id: string): Promise<ProfileResult> {
  const [fullProfile, passkeyResult] = await Promise.all([
    supabase.from('profiles').select(PROFILE_COLUMNS).eq('id', id).maybeSingle(),
    supabase.from('passkeys').select('id', { count: 'exact', head: true }),
  ])
  const profileResult = fullProfile.error
    ? await supabase.from('profiles').select(BASE_COLUMNS).eq('id', id).maybeSingle()
    : fullProfile

  if (profileResult.error) {
    return {
      profile: null,
      hasPasskey: false,
      notice: 'We could not load your account. Please try again.',
      signOut: false,
    }
  }

  const profile = profileResult.data as Profile | null

  if (!profile) {
    return {
      profile: null,
      hasPasskey: false,
      notice: 'We could not find your account.',
      signOut: true,
    }
  }

  if (!profile.is_active) {
    return {
      profile: null,
      hasPasskey: false,
      notice: 'Your account has been deactivated. Please contact the property owner.',
      signOut: true,
    }
  }

  return { profile, hasPasskey: (passkeyResult.count ?? 0) > 0, notice: null, signOut: false }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [sessionReady, setSessionReady] = useState(false)
  const [profileState, setProfileState] = useState<ProfileState | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setSessionReady(true)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next)
      setSessionReady(true)
    })

    return () => listener.subscription.unsubscribe()
  }, [])

  const userId = session?.user.id ?? null

  const applyResult = useCallback((id: string, result: ProfileResult) => {
    setProfileState({ userId: id, profile: result.profile, hasPasskey: result.hasPasskey })
    if (result.notice) setNotice(result.notice)
    if (result.signOut) supabase.auth.signOut()
  }, [])

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    fetchProfile(userId).then((result) => {
      if (!cancelled) applyResult(userId, result)
    })
    return () => {
      cancelled = true
    }
  }, [userId, applyResult])

  const current = profileState && profileState.userId === userId ? profileState : null
  const profile = current?.profile ?? null
  const hasPasskey = current?.hasPasskey ?? false
  const loading = !sessionReady || (session !== null && profileState?.userId !== userId)

  const needsOnboarding =
    profile !== null &&
    profile.role === 'guest' &&
    (!profile.username || (passkeysSupported() && !hasPasskey))

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
  }, [])

  const refreshProfile = useCallback(async () => {
    if (userId) applyResult(userId, await fetchProfile(userId))
  }, [userId, applyResult])

  const clearNotice = useCallback(() => setNotice(null), [])

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        hasPasskey,
        needsOnboarding,
        loading,
        notice,
        clearNotice,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
