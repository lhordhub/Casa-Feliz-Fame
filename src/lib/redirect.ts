const KEY = 'cf_redirect_after_login'

function safe(path: string | null) {
  if (!path || !path.startsWith('/') || path.startsWith('//')) return null
  if (path.startsWith('/login') || path.startsWith('/register') || path.startsWith('/welcome')) return null
  return path
}

export function rememberRedirect(path: string) {
  try {
    const clean = safe(path)
    if (clean) sessionStorage.setItem(KEY, clean)
  } catch {
    return
  }
}

export function peekRedirect() {
  try {
    return safe(sessionStorage.getItem(KEY))
  } catch {
    return null
  }
}

export function clearRedirect() {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    return
  }
}
