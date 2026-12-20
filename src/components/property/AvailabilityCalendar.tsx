import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { expandRanges, monthGrid, monthLabel } from '../../lib/dates'
import type { DateRange } from '../../types/property'

interface AvailabilityCalendarProps {
  unavailable: DateRange[]
  today: string
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const MAX_MONTHS_AHEAD = 11

function shiftMonth(year: number, month: number, delta: number) {
  const date = new Date(Date.UTC(year, month + delta, 1))
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() }
}

function MonthView({
  year,
  month,
  today,
  blocked,
  className = '',
}: {
  year: number
  month: number
  today: string
  blocked: Set<string>
  className?: string
}) {
  const cells = monthGrid(year, month)

  return (
    <div className={className}>
      <p className="mb-3 text-center text-sm font-semibold">{monthLabel(year, month)}</p>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-charcoal/50">
        {WEEKDAYS.map((day) => (
          <span key={day} className="py-1">
            {day}
          </span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((date, index) => {
          if (!date) return <span key={`empty-${index}`} />
          const past = date < today
          const taken = !past && blocked.has(date)
          const label = `${date}${taken ? ', unavailable' : past ? ', past' : ', available'}`

          let style = 'bg-white/70 text-charcoal'
          if (past) style = 'text-charcoal/30'
          if (taken) style = 'bg-champagne/50 text-charcoal/45 line-through'
          if (date === today) style += ' ring-1 ring-sage'

          return (
            <span
              key={date}
              aria-label={label}
              className={`flex aspect-square items-center justify-center rounded-lg text-sm ${style}`}
            >
              {Number(date.slice(8))}
            </span>
          )
        })}
      </div>
    </div>
  )
}

export default function AvailabilityCalendar({ unavailable, today }: AvailabilityCalendarProps) {
  const blocked = useMemo(() => expandRanges(unavailable), [unavailable])
  const startYear = Number(today.slice(0, 4))
  const startMonth = Number(today.slice(5, 7)) - 1
  const [offset, setOffset] = useState(0)

  const first = shiftMonth(startYear, startMonth, offset)
  const second = shiftMonth(startYear, startMonth, offset + 1)

  const navClass =
    'flex h-10 w-10 items-center justify-center rounded-full border border-champagne transition-colors hover:bg-champagne/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage disabled:cursor-not-allowed disabled:opacity-40'

  return (
    <div className="rounded-2xl border border-champagne/70 bg-white/60 p-5">
      <div className="mb-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setOffset((value) => value - 1)}
          disabled={offset === 0}
          aria-label="Previous month"
          className={navClass}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <div className="flex items-center gap-4 text-xs text-charcoal/60">
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-white ring-1 ring-champagne" /> Available
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-champagne/60" /> Unavailable
          </span>
        </div>
        <button
          type="button"
          onClick={() => setOffset((value) => value + 1)}
          disabled={offset >= MAX_MONTHS_AHEAD - 1}
          aria-label="Next month"
          className={navClass}
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        <MonthView year={first.year} month={first.month} today={today} blocked={blocked} />
        <MonthView
          year={second.year}
          month={second.month}
          today={today}
          blocked={blocked}
          className="hidden md:block"
        />
      </div>
    </div>
  )
}
