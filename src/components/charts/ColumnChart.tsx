import { useId, useState } from 'react'
import type { MonthPoint } from '../../lib/analytics'

interface ColumnChartProps {
  title: string
  subtitle?: string
  data: MonthPoint[]
  format: (value: number) => string
  axisFormat?: (value: number) => string
  integer?: boolean
}

const WIDTH = 640
const HEIGHT = 240
const MARGIN = { top: 16, right: 12, bottom: 30, left: 52 }
const MAX_BAR = 24

function niceStep(raw: number) {
  if (raw <= 0) return 1
  const exponent = Math.pow(10, Math.floor(Math.log10(raw)))
  const fraction = raw / exponent
  const step = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10
  return step * exponent
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function monthName(key: string) {
  const [year, month] = key.split('-')
  const index = Number(month) - 1
  return MONTHS[index] ? `${MONTHS[index]} ${year}` : key
}

export default function ColumnChart({ title, subtitle, data, format, axisFormat = format, integer = false }: ColumnChartProps) {
  const headingId = useId()
  const [active, setActive] = useState<number | null>(null)
  const [asTable, setAsTable] = useState(false)

  const rawMax = Math.max(0, ...data.map((point) => point.value))
  const rawMin = Math.min(0, ...data.map((point) => point.value))
  const step = Math.max(integer ? 1 : 0, niceStep((rawMax - rawMin) / 4 || 1))
  const max = Math.max(step, Math.ceil(rawMax / step) * step)
  const low = Math.floor(rawMin / step) * step
  const plotWidth = WIDTH - MARGIN.left - MARGIN.right
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom
  const band = plotWidth / data.length
  const barWidth = Math.min(MAX_BAR, band * 0.6)
  const y = (value: number) => MARGIN.top + plotHeight - ((value - low) / (max - low)) * plotHeight
  const zero = y(0)
  const ticks = Array.from({ length: Math.round((max - low) / step) + 1 }, (_, i) => low + i * step)
  const empty = data.every((point) => point.value === 0)

  const activePoint = active !== null ? data[active] : null

  return (
    <section className="rounded-2xl border border-champagne bg-white/60 p-5" aria-labelledby={headingId}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id={headingId} className="font-display text-2xl font-semibold">
            {title}
          </h2>
          {subtitle && <p className="text-sm text-charcoal/60">{subtitle}</p>}
        </div>
        <button
          type="button"
          onClick={() => setAsTable((value) => !value)}
          className="rounded-full border border-champagne px-3 py-1.5 text-xs font-medium hover:bg-champagne/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage"
        >
          {asTable ? 'Show chart' : 'View as table'}
        </button>
      </div>

      {asTable ? (
        <table className="mt-4 w-full text-sm">
          <thead>
            <tr className="text-left text-charcoal/60">
              <th className="py-2 font-medium">Month</th>
              <th className="py-2 text-right font-medium">{title}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((point) => (
              <tr key={point.key} className="border-t border-champagne/60">
                <td className="py-2">{monthName(point.key)}</td>
                <td className="py-2 text-right">{format(point.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="relative mt-4" onMouseLeave={() => setActive(null)}>
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            className="h-auto w-full"
            role="img"
            aria-label={`${title}, last 12 months. ${empty ? 'No data yet.' : 'Use the table view for exact values.'}`}
          >
            {ticks.map((tick) => (
              <g key={tick}>
                <line x1={MARGIN.left} x2={WIDTH - MARGIN.right} y1={y(tick)} y2={y(tick)} stroke="#D8C3A5" strokeOpacity={tick === 0 ? 0.9 : 0.4} strokeWidth={1} />
                <text x={MARGIN.left - 8} y={y(tick) + 4} textAnchor="end" fontSize={11} fill="#5b615d">
                  {axisFormat(tick)}
                </text>
              </g>
            ))}

            {data.map((point, index) => {
              const x = MARGIN.left + band * index + (band - barWidth) / 2
              const top = y(Math.max(point.value, 0))
              const bottom = y(Math.min(point.value, 0))
              const height = Math.max(bottom - top, point.value === 0 ? 0 : 2)
              const radius = Math.min(4, height / 2)
              const positive = point.value >= 0
              const path = positive
                ? `M${x},${top + height} V${top + radius} Q${x},${top} ${x + radius},${top} H${x + barWidth - radius} Q${x + barWidth},${top} ${x + barWidth},${top + radius} V${top + height} Z`
                : `M${x},${zero} V${zero + height - radius} Q${x},${zero + height} ${x + radius},${zero + height} H${x + barWidth - radius} Q${x + barWidth},${zero + height} ${x + barWidth},${zero + height - radius} V${zero} Z`
              return (
                <g key={point.key}>
                  {height > 0 && <path d={path} fill="#5C7054" opacity={active === null || active === index ? 1 : 0.45} />}
                  <text x={x + barWidth / 2} y={HEIGHT - 10} textAnchor="middle" fontSize={11} fill="#5b615d">
                    {point.label}
                  </text>
                  <rect
                    x={MARGIN.left + band * index}
                    y={MARGIN.top}
                    width={band}
                    height={plotHeight}
                    fill="transparent"
                    tabIndex={0}
                    role="img"
                    aria-label={`${monthName(point.key)}: ${format(point.value)}`}
                    onMouseEnter={() => setActive(index)}
                    onFocus={() => setActive(index)}
                    onBlur={() => setActive(null)}
                    className="focus-visible:outline-none"
                  />
                </g>
              )
            })}
          </svg>

          {activePoint && active !== null && (
            <div
              className="pointer-events-none absolute -translate-x-1/2 whitespace-nowrap rounded-xl border border-champagne bg-white px-3 py-2 text-xs shadow-sm"
              style={{
                left: `${((MARGIN.left + band * active + band / 2) / WIDTH) * 100}%`,
                top: 0,
              }}
              role="status"
            >
              <p className="whitespace-nowrap text-charcoal/60">{monthName(activePoint.key)}</p>
              <p className="font-semibold">{format(activePoint.value)}</p>
            </div>
          )}

          {empty && (
            <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-charcoal/55">
              No data yet
            </p>
          )}
        </div>
      )}
    </section>
  )
}
