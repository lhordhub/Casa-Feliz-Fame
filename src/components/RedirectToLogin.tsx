import { useEffect } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { rememberRedirect } from '../lib/redirect'

export default function RedirectToLogin() {
  const location = useLocation()
  const target = `${location.pathname}${location.search}`

  useEffect(() => {
    rememberRedirect(target)
  }, [target])

  return <Navigate to="/login" replace />
}
