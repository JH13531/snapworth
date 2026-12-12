import { useMemo, useRef } from 'react'
import Decimal from 'decimal.js'
import EChart from '@/components/EChart'
import type { Account, SubAccount, Snapshot, ExchangeRate } from '@/types'
import { summarizeMonth, allMonths, resolveChartRange, formatMoney, pctChange } from '@/lib/money'
import { formatMonthShort, formatMonth, breakMonthGaps, prevMonth } from '@/lib/date'
import { formatCompact } from '@/lib/i18n-locale'
import { useTranslation } from '@/lib/i18n'

interface Props {
  accounts: Account[]
  subAccounts?: SubAccount[]
  snapshots: Snapshot[]
  rates: ExchangeRate[]
  base: string
  hide: boolean
  invertColor: boolean
  range?: number | 'year'
  onMonthClick?: (month: string) => void
}

interface ChangePoint {
  month: string
  priorMonth: string
  delta: Decimal
  pct: Decimal | null
}

/**
 * 月度净变动柱状图：展示每个有记录月份相对上一个有记录月份的净资产增量，
 * 叠加区间月均虚线，帮助识别储蓄/投资加速期与大额回撤期。
 */
export default function NetChangeBarChart({
  accounts,
  subAccounts = [],
  snapshots,
  rates,
  base,
  hide,
  invertColor,
  range,
  onMonthClick,
}: Props) {
  const { t } = useTranslation()
  const shownRef = useRef<string[]>([])
  const validMonthsRef = useRef<Set<string>>(new Set())

  const { points, shown, avgDelta, positiveCount, totalCount } = useMemo(() => {
    const months = allMonths(snapshots)
    if (months.length < 2) {
      return {
        points: new Map<string, ChangePoint>(),
        shown: [] as string[],
        avgDelta: new Decimal(0),
        positiveCount: 0,
        totalCount: 0,
      }
    }

    const netByMonth = new Map<string, Decimal>()
    for (const m of months) {
      netByMonth.set(m, summarizeMonth(accounts, snapshots, rates, m, base, subAccounts).networth)
    }

    const pointMap = new Map<string, ChangePoint>()
    const changeMonths: string[] = []
    for (let i = 1; i < months.length; i++) {
      const m = months[i]
      const prev = months[i - 1]
      const curNet = netByMonth.get(m)!
      const prevNet = netByMonth.get(prev)!
      const delta = curNet.sub(prevNet)
      pointMap.set(m, {
        month: m,
        priorMonth: prev,
        delta,
        pct: pctChange(curNet, prevNet),
      })
      changeMonths.push(m)
    }

    let resolved = resolveChartRange(changeMonths, range)
    if (range === 'year' || range === undefined) {
      resolved = breakMonthGaps(resolved)
    }

    let sum = new Decimal(0)
    let up = 0
    let count = 0
    for (const m of resolved) {
      const pt = pointMap.get(m)
      if (!pt) continue
      sum = sum.add(pt.delta)
      if (pt.delta.gt(0)) up++
      count++
    }

    const avg = count > 0 ? sum.div(count) : new Decimal(0)
    return {
      points: pointMap,
      shown: resolved,
      avgDelta: avg,
      positiveCount: up,
      totalCount: count,
    }
  }, [accounts, subAccounts, snapshots, rates, base, range])

  const option = useMemo(() => {
    shownRef.current = shown
    validMonthsRef.current = new Set(points.keys())

    const upColor = invertColor ? '#10b981' : '#ef4444'
    const downColor = invertColor ? '#ef4444' : '#10b981'

    const data = shown.map((m) => {
      const pt = points.get(m)
      if (!pt) return null
      const val = pt.delta.toNumber()
      const isUp = val >= 0
      return {
        value: val,
        itemStyle: {
          color: isUp ? upColor : downColor,
          borderRadius: isUp ? [4, 4, 0, 0] : [0, 0, 4, 4],
        },
      }
    })

    const markLine =
      totalCount >= 2
        ? {
            symbol: ['none', 'none'],
            silent: true,
            lineStyle: { type: 'dashed', color: '#94a3b8', width: 1.5 },
            label: {
              show: !hide,
              position: 'insideEndTop',
              formatter: () => `${t('net_change_bar.avg')} ${avgDelta.gte(0) ? '+' : ''}${formatCompact(avgDelta.toNumber())}`,
              color: '#94a3b8',
              fontSize: 10,
            },
            data: [{ yAxis: avgDelta.toNumber() }],
          }
        : undefined

    return {
      grid: { left: 10, right: 10, top: 22, bottom: 24, containLabel: true },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: { dataIndex: number }[]) => {
          if (!params.length) return ''
          const m = shown[params[0].dataIndex]
          if (!m) return ''
          const pt = points.get(m)
          if (!pt) {
            return `<b>${formatMonth(m)}</b><br/><span style="color:#94a3b8">${t('chart.not_recorded')}</span>`
          }
          const isUp = pt.delta.gte(0)
          const sign = isUp ? '+' : ''
          const color = isUp ? upColor : downColor
          const pctStr = pt.pct !== null ? ` (${sign}${pt.pct.toFixed(1)}%)` : ''
          const priorLabel =
            pt.priorMonth === prevMonth(m)
              ? t('analytics.kpi_mom_short')
              : t('dashboard.compare_with', { month: pt.priorMonth.slice(5) })
          const hint = onMonthClick ? `<br/><span style="color:#3b82f6">${t('net_change_bar.tooltip_hint')}</span>` : ''
          return (
            `<b>${formatMonth(m)}</b> <span style="color:#94a3b8;font-size:11px">(${priorLabel})</span><br/>` +
            `<span style="color:${color};font-weight:600">${sign}${formatMoney(pt.delta, base, hide)}${pctStr}</span>` +
            hint
          )
        },
      },
      xAxis: {
        type: 'category',
        data: shown,
        axisLabel: {
          color: '#94a3b8',
          fontSize: 11,
          formatter: (v: string) => formatMonthShort(v),
        },
        axisLine: { lineStyle: { color: '#94a3b8' } },
        axisTick: { show: false },
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          color: '#94a3b8',
          fontSize: 11,
          formatter: (v: number) => (hide ? '****' : formatCompact(v)),
        },
        splitLine: { lineStyle: { color: 'rgba(148,163,184,0.15)' } },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 28,
          data,
          markLine,
        },
      ],
    }
  }, [shown, points, totalCount, avgDelta, hide, invertColor, base, onMonthClick, t])

  const onEvents = useMemo(() => {
    if (!onMonthClick) return undefined
    return {
      click: (params: { dataIndex?: number }) => {
        const idx = params.dataIndex
        if (idx === undefined) return
        const m = shownRef.current[idx]
        if (m && validMonthsRef.current.has(m)) onMonthClick(m)
      },
    }
  }, [onMonthClick])

  if (totalCount === 0) {
    return <div className="py-10 text-center text-sm text-slate-400">{t('net_change_bar.need_two')}</div>
  }

  const avgPositive = avgDelta.gte(0)
  const avgColor = avgDelta.isZero()
    ? 'text-slate-400'
    : invertColor
      ? avgPositive ? 'text-green-500' : 'text-red-500'
      : avgPositive ? 'text-red-500' : 'text-green-500'

  return (
    <div>
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs mb-1">
        <span className="text-slate-400">{t('net_change_bar.avg')}</span>
        <span className={`font-medium tabular-nums ${avgColor}`}>
          {!hide && avgPositive && !avgDelta.isZero() ? '+' : ''}{formatMoney(avgDelta, base, hide)}
        </span>
        <span className="text-slate-300 dark:text-slate-600">·</span>
        <span className="text-slate-400">
          {t('net_change_bar.positive_months', { up: positiveCount, total: totalCount })}
        </span>
      </div>
      <EChart option={option} style={{ height: 220 }} onEvents={onEvents} />
    </div>
  )
}
