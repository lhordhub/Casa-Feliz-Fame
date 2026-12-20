import { Navigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '../context/useAuth'
import { homePathFor } from '../lib/roles'
import type { Role } from '../types/auth'
import LoadingScreen from './LoadingScreen'
import RedirectToLogin from './RedirectToLogin'

interface ProtectedRouteProps {
  allowedRoles: Role[]
  children: ReactNode
}

export default function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { session, profile, loading, needsOnboarding } = useAuth()

  if (loading) return <LoadingScreen />

  if (!session || !profile) return <RedirectToLogin />

  if (needsOnboarding) return <Navigate to="/welcome" replace />

  if (!allowedRoles.includes(profile.role)) {
    return <Navigate to={homePathFor(profile.role)} replace />
  }

  return <>{children}</>
}
