import { useEffect, useState } from 'react'
import { fetchQuote } from '../services/bookingService'
import type { Quote } from '../types/booking'

interface Result {
  key: string
  quote: Quote | null
  error: string | null
}

export function useQuote(checkIn: string, checkOut: string, guests: number) {
  const key = `${checkIn}|${checkOut}|${guests}`
  const ready = Boolean(checkIn && checkOut && Number.isInteger(guests) && guests > 0)
  const [result, setResult] = useState<Result | null>(null)

  useEffect(() => {
    if (!ready) return
    let cancelled = false
    const timer = setTimeout(() => {
      fetchQuote(checkIn, checkOut, guests)
        .then((quote) => {
          if (!cancelled) setResult({ key, quote, error: null })
        })
        .catch((error: Error) => {
          if (!cancelled) setResult({ key, quote: null, error: error.message })
        })
    }, 350)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [key, ready, checkIn, checkOut, guests])

  const current = ready && result?.key === key ? result : null

  return {
    quote: current?.quote ?? null,
    error: current?.error ?? null,
    loading: ready && current === null,
  }
}
