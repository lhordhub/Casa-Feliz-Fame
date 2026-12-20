import { useEffect, useState } from 'react'
import { fetchPropertyBundle } from '../services/propertyService'
import type { PropertyBundle } from '../types/property'

export type PropertyState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: PropertyBundle }

export function usePropertyData(): PropertyState {
  const [state, setState] = useState<PropertyState>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false
    fetchPropertyBundle()
      .then((data) => {
        if (!cancelled) setState({ status: 'ready', data })
      })
      .catch((error: Error) => {
        if (!cancelled) setState({ status: 'error', message: error.message })
      })
    return () => {
      cancelled = true
    }
  }, [])

  return state
}
