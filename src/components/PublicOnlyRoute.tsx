import type { ReactNode } from 'react'
import { useAuth } from '../context/useAuth'
import { homePathFor } from '../lib/roles'
import LoadingScreen from './LoadingScreen'
import PostLoginRedirect from './PostLoginRedirect'
import { Navigate } from 'react-router-dom'

export default function PublicOnlyRoute({ children }: { children: ReactNode }) {
  const { session, profile, loading, needsOnboarding } = useAuth()

  if (loading) return <LoadingScreen />

  if (session && profile) {
    if (needsOnboarding) return <Navigate to="/welcome" replace />
    return <PostLoginRedirect fallback={homePathFor(profile.role)} />
  }

  return <>{children}</>
}
