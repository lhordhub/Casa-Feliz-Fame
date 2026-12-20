export async function readFunctionError(error: unknown, fallback: string) {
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
