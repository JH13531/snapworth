import { useId, useState } from 'react'
import Decimal from 'decimal.js'
import { formatMoney, pctChange } from '@/lib/money'
import { formatMonth, formatMonthShort } from '@/lib/date'

export interface AccountTrendData {
  points: { month: string; value: number }[]
  delta: Decimal
  pct: Decimal | null
  isLiability: boolean
}

export function resolveTrendColor(
  delta: Decimal,
  isLiability: boolean,
  invert: boolean,
): { hex: string; textClass: string } {
  if (delta.isZero()) {
    return { hex: '#94a3b8', textClass: 'text-slate-400' }
  }
  const good = isLiability ? delta.lt(0) : delta.gt(0)
  const warm = invert ? !good : good
  return warm
    ? { hex: '#ef4444', textClass: 'text-red-500' }
    : { hex: '#10b981', textClass: 'text-green-500' }
}

function buildSvgCoords(points: { value: number }[], width: number, height: number, padX = 2, padY = 3) {
  const vals = points.map((p) => p.value)
  const min = Math.min(...vals)
  const max = Math.max(...vals)
  const innerW = Math.max(1, width - padX * 2)
  const innerH = Math.max(1, height - padY * 2)
  const span = max - min

  const coords = points.map((p, idx) => {
    const x = points.length > 1 ? padX + (idx / (points.length - 1)) * innerW : width / 2
    const y = span === 0 ? height / 2 : padY + (1 - (p.value - min) / span) * innerH
    return { x, y }
  })

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ')
  const areaPath = `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${height} L${coords[0].x.toFixed(1)},${height} Z`
  return { coords, linePath, areaPath }
}

export function MiniSparkline({
  points,
  color,
  width = 52,
  height = 20,
  className = '',
}: {
  points: { month: string; value: number }[]
  color: string
  width?: number
  height?: number
  className?: string
}) {
  const gradId = useId()
  if (points.length < 2) return null
  const { coords, linePath, areaPath } = buildSvgCoords(points, width, height)
  const last = coords[coords.length - 1]

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={`shrink-0 overflow-visible block ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path d={linePath} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={last.x} cy={last.y} r="2" fill={color} />
    </svg>
  )
}

export function AccountTrendPopover({
  accountName,
  trend,
  base,
  hide,
  invert,
}: {
  accountName: string
  trend: AccountTrendData
  base: string
  hide: boolean
  invert: boolean
}) {
  const gradId = useId()
  const [activeIdx, setActiveIdx] = useState<number | null>(null)
  const { points, delta, pct, isLiability } = trend
  if (points.length < 2) return null

  const overallColor = resolveTrendColor(delta, isLiability, invert)
  const first = points[0]
  const last = points[points.length - 1]
  const width = 232
  const height = 72
  const padX = 6
  const padY = 8
  const { coords, linePath, areaPath } = buildSvgCoords(points, width, height, padX, padY)
  const pFirst = coords[0]
  const pLast = coords[coords.length - 1]

  // 鼠标悬停到具体月份时，动态切换为该月余额与较前一个数据点的变动
  const activePoint = activeIdx !== null ? points[activeIdx] : null
  const activePrev = activeIdx !== null && activeIdx > 0 ? points[activeIdx - 1] : null
  const displayValue = activePoint ? activePoint.value : last.value
  const displayDelta = activePoint
    ? (activePrev ? new Decimal(activePoint.value).sub(activePrev.value) : null)
    : delta
  const displayPct = activePoint
    ? (activePrev ? pctChange(new Decimal(activePoint.value), new Decimal(activePrev.value)) : null)
    : pct
  const displayTone = displayDelta
    ? resolveTrendColor(displayDelta, isLiability, invert)
    : { hex: overallColor.hex, textClass: 'text-slate-400' }

  const activeCoord = activeIdx !== null ? coords[activeIdx] : null

  function handleMouseMove(e: React.MouseEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    if (rect.width <= 0) return
    const ratio = (e.clientX - rect.left) / rect.width
    const clamped = Math.min(1, Math.max(0, ratio))
    const idx = Math.round(clamped * (points.length - 1))
    setActiveIdx(idx)
  }

  return (
    <div
      className="w-64 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-xl"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-baseline justify-between gap-2 mb-1">
        <span className="text-xs font-semibold truncate text-slate-700 dark:text-slate-200">{accountName}</span>
        <span className="text-[10px] text-slate-400 shrink-0 tabular-nums">
          {activePoint
            ? formatMonth(activePoint.month)
            : `${formatMonthShort(first.month)} → ${formatMonthShort(last.month)}`}
        </span>
      </div>
      <div className="flex items-baseline justify-between gap-2 mb-2">
        <span className="text-sm font-bold tabular-nums text-slate-800 dark:text-slate-100">
          {formatMoney(displayValue, base, hide)}
        </span>
        {displayDelta !== null && (
          <span className={`text-[11px] font-medium tabular-nums ${displayTone.textClass}`}>
            {hide ? '****' : `${displayDelta.gte(0) ? '+' : ''}${formatMoney(displayDelta, base)}`}
            {displayPct !== null && ` (${displayPct.gte(0) ? '+' : ''}${displayPct.toFixed(1)}%)`}
          </span>
        )}
      </div>
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setActiveIdx(null)}
        className="w-full overflow-visible cursor-crosshair select-none"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={overallColor.hex} stopOpacity="0.24" />
            <stop offset="100%" stopColor={overallColor.hex} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill={`url(#${gradId})`} />
        <path d={linePath} fill="none" stroke={overallColor.hex} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {activeCoord ? (
          <>
            <line
              x1={activeCoord.x}
              y1={0}
              x2={activeCoord.x}
              y2={height}
              stroke="#94a3b8"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            <circle cx={activeCoord.x} cy={activeCoord.y} r="4" fill="#fff" stroke={overallColor.hex} strokeWidth="2" />
          </>
        ) : (
          <>
            <circle cx={pFirst.x} cy={pFirst.y} r="2.5" fill="#fff" stroke={overallColor.hex} strokeWidth="1.5" />
            <circle cx={pLast.x} cy={pLast.y} r="3" fill={overallColor.hex} />
          </>
        )}
      </svg>
    </div>
  )
}
