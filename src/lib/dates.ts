const DAY_MS = 24 * 60 * 60 * 1000

export function todayIn(timeZone: string) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date())
  } catch {
    return new Date().toISOString().slice(0, 10)
  }
}

function toUtc(date: string) {
  return Date.parse(`${date}T00:00:00Z`)
}

export function addDays(date: string, days: number) {
  return new Date(toUtc(date) + days * DAY_MS).toISOString().slice(0, 10)
}

export function nightsBetween(checkIn: string, checkOut: string) {
  return Math.round((toUtc(checkOut) - toUtc(checkIn)) / DAY_MS)
}

export function expandRanges(ranges: { start_date: string; end_date: string }[]) {
  const days = new Set<string>()
  for (const range of ranges) {
    let current = range.start_date
    let guard = 0
    while (current < range.end_date && guard < 800) {
      days.add(current)
      current = addDays(current, 1)
      guard += 1
    }
  }
  return days
}

export function hasUnavailableNight(checkIn: string, checkOut: string, blocked: Set<string>) {
  let current = checkIn
  let guard = 0
  while (current < checkOut && guard < 800) {
    if (blocked.has(current)) return true
    current = addDays(current, 1)
    guard += 1
  }
  return false
}

export function monthGrid(year: number, month: number) {
  const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay()
  const dayCount = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const cells: (string | null)[] = Array.from({ length: firstWeekday }, () => null)
  for (let day = 1; day <= dayCount; day += 1) {
    const mm = String(month + 1).padStart(2, '0')
    const dd = String(day).padStart(2, '0')
    cells.push(`${year}-${mm}-${dd}`)
  }
  return cells
}

export function monthLabel(year: number, month: number) {
  return new Date(Date.UTC(year, month, 1)).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    month: 'long',
    year: 'numeric',
  })
}
