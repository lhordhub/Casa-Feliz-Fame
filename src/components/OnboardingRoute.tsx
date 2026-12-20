import { Navigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '../context/useAuth'
import { homePathFor } from '../lib/roles'
import LoadingScreen from './LoadingScreen'
import PostLoginRedirect from './PostLoginRedirect'

export default function OnboardingRoute({ children }: { children: ReactNode }) {
  const { session, profile, loading, needsOnboarding } = useAuth()

  if (loading) return <LoadingScreen />

  if (!session || !profile) return <Navigate to="/login" replace />

  if (!needsOnboarding) return <PostLoginRedirect fallback={homePathFor(profile.role)} />

  return <>{children}</>
}
