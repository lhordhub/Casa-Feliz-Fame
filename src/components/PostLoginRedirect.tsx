import { useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { clearRedirect, peekRedirect } from '../lib/redirect'

export default function PostLoginRedirect({ fallback }: { fallback: string }) {
  const stored = peekRedirect()

  useEffect(() => {
    if (stored) clearRedirect()
  }, [stored])

  return <Navigate to={stored ?? fallback} replace />
}
