const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PHONE_PATTERN = /^\+?[0-9\s-]{7,15}$/

const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/

export const MIN_PASSWORD_LENGTH = 6

export function validateFullName(value: string) {
  const name = value.trim()
  if (name.length < 2) return 'Enter your full name'
  if (name.length > 80) return 'Name is too long'
  return null
}

export function validateEmail(value: string) {
  const email = value.trim()
  if (!email) return 'Email is required'
  if (!EMAIL_PATTERN.test(email)) return 'Enter a valid email address'
  return null
}

export function validatePhone(value: string) {
  const phone = value.trim()
  if (!phone) return null
  if (!PHONE_PATTERN.test(phone)) return 'Enter a valid phone number'
  return null
}

export function validateUsername(value: string) {
  const name = value.trim().toLowerCase()
  if (!name) return 'Username is required'
  if (!USERNAME_PATTERN.test(name)) return 'Use 3-20 characters: letters, numbers or underscore'
  return null
}

export function validatePassword(value: string) {
  if (!value) return 'Password is required'
  if (value.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`
  }
  return null
}
