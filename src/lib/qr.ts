const PREFIX = 'casafeliz:'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function encodeToken(token: string) {
  return `${PREFIX}${token}`
}

export function parseToken(text: string) {
  const trimmed = text.trim()
  const candidate = trimmed.toLowerCase().startsWith(PREFIX) ? trimmed.slice(PREFIX.length).trim() : trimmed
  return UUID.test(candidate) ? candidate.toLowerCase() : null
}
