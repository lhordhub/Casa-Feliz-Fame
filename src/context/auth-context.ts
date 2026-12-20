import { createContext } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { Profile } from '../types/auth'

export interface AuthContextValue {
  session: Session | null
  profile: Profile | null
  hasPasskey: boolean
  needsOnboarding: boolean
  loading: boolean
  notice: string | null
  clearNotice: () => void
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
