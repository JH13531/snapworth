import EChart from '@/components/EChart'
import { useMemo, useRef, useEffect, useState } from 'react'
import type { Account, SubAccount, Snapshot, ExchangeRate } from '@/types'
import { summarizeMonth, allMonths, resolveChartRange, formatMoney } from '@/lib/money'
import { formatMonthShort, formatMonth, breakMonthGaps, nextMonth } from '@/lib/date'
import { formatCompact } from '@/lib/i18n-locale'
import { useTranslation } from '@/lib/i18n'
import echarts from '@/lib/echarts'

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
  /** 点击「未记录」的月份时触发（用于补录）。不传则点击无效。 */
  onMonthFill?: (month: string) => void
  /** 未记录月份的提示文案，出现在 tooltip 里。 */
  fillHint?: string
}

export default function NetWorthChart({
  accounts,
  subAccounts = [],
  snapshots,
  rates,
  base,
  hide,
  invertColor,
  range,
  onMonthClick,
  onMonthFill,
  fillHint,
}: Props) {
  const { t } = useTranslation()
  const monthsRef = useRef<string[]>([])
  const hasDataRef = useRef<Set<string>>(new Set())
  const chartRef = useRef<echarts.ECharts | null>(null)
  /**
   * 资产/负债默认隐藏。
   *
   * 三条线共用一条 y 轴时，资产（约 85 万）和负债（负值，约 -70 万）会把量程撑到 ±90 万，
   * 而净资产往往只有几万到十几万 —— 净值曲线被压成一条近乎水平的线，看不出增长。
   * 默认只画净值，资产/负债留在图例里，点一下即可叠加。
   */
  const [auxVisible, setAuxVisible] = useState({ asset: false, liability: false })

  const option = useMemo(() => {
    const months = allMonths(snapshots)
    const hasData = new Set(months)
    let shown: string[] = resolveChartRange(months, range)
    // 「今年 / 全部」视图里，如果月份之间有断档，插入占位月份让折线断开
    // （数字范围视图里 shown 已经是连续的，不需要再处理）
    if (range === 'year' || range === undefined) {
      shown = breakMonthGaps(shown)
    }
    monthsRef.current = shown
    hasDataRef.current = hasData

    const sNet = t('chart.networth')
    const sAsset = t('chart.asset')
    const sLiab = t('chart.liability')
    const fillText = fillHint ?? t('chart.fill')

    // 未记账的月份置 null：折线在此断开，避免把「没记录」画成 0 或直接跨过去
    const netValues: (number | null)[] = []
    const assetValues: (number | null)[] = []
    const liabValues: (number | null)[] = []

    for (const m of shown) {
      if (!hasData.has(m)) {
        netValues.push(null)
        assetValues.push(null)
        liabValues.push(null)
        continue
      }
      const s = summarizeMonth(accounts, snapshots, rates, m, base, subAccounts)
      netValues.push(s.networth.toNumber())
      assetValues.push(s.assets.toNumber())
      liabValues.push(-s.liabilities.toNumber())
    }


    return {
      legend: {
        data: [sNet, sAsset, sLiab],
        // 资产/负债默认收起：三条线同轴会把净值压成一条平线
        selected: {
          [sAsset]: auxVisible.asset,
          [sLiab]: auxVisible.liability,
        },
        bottom: 0,
        textStyle: { color: '#94a3b8', fontSize: 11 },
        itemWidth: 12,
        itemHeight: 8,
      },
      grid: { left: 10, right: 10, top: 20, bottom: 36, containLabel: true },
      tooltip: {
        trigger: 'axis',
        formatter: (params: { dataIndex: number; seriesName: string; value: number | null }[]) => {
          if (!params.length) return ''
          const idx = params[0].dataIndex
          const m = shown[idx]
          if (!m) return ''
          const lines = params
            .filter((p) => p.value !== null && p.value !== undefined)
            .map((p) => {
              const color = p.seriesName === sNet ? '#3b82f6' : p.seriesName === sAsset ? '#22c55e' : '#ef4444'
              return `<span style="color:${color}">●</span> ${p.seriesName}: ${hide ? '****' : formatMoney(p.value as number, base)}`
            })
          if (!lines.length) {
            // 该月没有任何记录：折线在这里是断开的
            const hint = onMonthFill ? `<br/><span style="color:#3b82f6">${fillText}</span>` : ''
            return `<b>${formatMonth(m)}</b><br/><span style="color:#94a3b8">${t('chart.not_recorded')}</span>${hint}`
          }

          // 环比：与「上一个有数据的月份」比，跨断档也不会把隔了几个月的差值说成上月变化
          const curNet = netValues[idx]
          let prevNet: number | null = null
          for (let i = idx - 1; i >= 0; i--) {
            const v = netValues[i]
            if (v !== null) { prevNet = v; break }
          }
          let deltaLine = ''
          if (curNet !== null && prevNet !== null && prevNet !== 0) {
            const d = curNet - prevNet
            const pct = (d / Math.abs(prevNet)) * 100
            if (hide) {
              deltaLine = `<br/><span style="color:#94a3b8">${t('chart.vs_prev')} ****</span>`
            } else {
              const up = d >= 0
              const warm = invertColor ? !up : up
              const color = warm ? '#ef4444' : '#10b981'
              deltaLine = `<br/><span style="color:${color}">${t('chart.vs_prev')} ${up ? '+' : ''}${formatMoney(d, base)} (${up ? '+' : ''}${pct.toFixed(1)}%)</span>`
            }
          }
          return `<b>${formatMonth(m)}</b><br/>${lines.join('<br/>')}${deltaLine}`
        },
      },
      xAxis: {
        type: 'category',
        data: shown.map(formatMonthShort),
        axisLine: { lineStyle: { color: '#94a3b8' } },
        axisLabel: {
          color: '#94a3b8',
          fontSize: 11,
          // 在以下情况显示完整年月，避免跨年数据只看到「7月 → 9月」误以为相邻：
          //   - 第一个月
          //   - 紧跟在断档（占位月）之后
          //   - 一月份（年首）
          // 占位月份本身不显示标签
          formatter: (_value: string, index: number) => {
            const m = shown[index]
            if (!m) return ''
            if (!hasData.has(m)) return ''
            const prev = index > 0 ? shown[index - 1] : null
            const isFirst = index === 0
            const afterGap = prev !== null && (!hasData.has(prev) || nextMonth(prev) !== m)
            const isJanuary = m.endsWith('-01')
            return isFirst || afterGap || isJanuary ? formatMonth(m) : formatMonthShort(m)
          },
        },
        axisTick: { show: false },
      },
      yAxis: {
        type: 'value',
        // 净资产是「存量」指标，百万级金额配几万级月变化，从 0 起会把曲线压成一条平线。
        // 自适应量程可以看清波动；代价是视觉斜率被放大，所以面积填充一并去掉
        // （从非零基线填充的面积不代表金额），并在 tooltip 里给出环比金额与百分比。
        scale: true,
        axisLabel: {
          color: '#94a3b8',
          fontSize: 11,
          formatter: (v: number) => hide ? '****' : formatCompact(v),
        },
        splitLine: { lineStyle: { color: 'rgba(148,163,184,0.15)' } },
      },
      series: [
        {
          name: sAsset,
          type: 'line',
          data: assetValues,
          lineStyle: { opacity: 0.55, width: 1.5 },
          itemStyle: { color: '#22c55e' },
          symbol: 'none',
          // 不做平滑：数据点稀疏时贝塞尔插值会「编」出中间趋势，
          // 配合自适应 y 轴会进一步放大视觉波动
          smooth: false,
        },
        {
          name: sLiab,
          type: 'line',
          data: liabValues,
          lineStyle: { opacity: 0.55, width: 1.5 },
          itemStyle: { color: '#ef4444' },
          symbol: 'none',
          // 不做平滑：数据点稀疏时贝塞尔插值会「编」出中间趋势，
          // 配合自适应 y 轴会进一步放大视觉波动
          smooth: false,
        },
        {
          name: sNet,
          type: 'line',
          data: netValues,
          lineStyle: { width: 2.5, color: '#3b82f6' },
          itemStyle: { color: '#3b82f6' },
          symbol: 'circle',
          symbolSize: 6,
          // 不做平滑：数据点稀疏时贝塞尔插值会「编」出中间趋势，
          // 配合自适应 y 轴会进一步放大视觉波动
          smooth: false,
        },
      ],
    }
  }, [accounts, subAccounts, snapshots, rates, base, hide, invertColor, range, t, fillHint, auxVisible])

  // 使用 ZRender 点击事件 — 点击图表网格任意位置都能触发，而非仅在数据点上
  useEffect(() => {
    const chart = chartRef.current
    if (!chart || !onMonthClick) return
    const zr = chart.getZr()
    const handler = (params: { offsetX: number; offsetY: number }) => {
      const point: [number, number] = [params.offsetX, params.offsetY]
      // 图例在绘图区之外。不拦掉的话，点图例切换显示会被当成「点了某个月」直接跳转复盘页 ——
      // 资产/负债默认收起后，用户一定会去点图例，这个问题会立刻暴露。
      if (!chart.containPixel({ gridIndex: 0 }, point)) return
      const xVal = chart.convertFromPixel({ gridIndex: 0 }, point)
      if (!xVal || typeof xVal[0] !== 'number') return
      const idx = Math.round(xVal[0])
      const m = monthsRef.current[idx]
      if (!m) return
      if (hasDataRef.current.has(m)) {
        // 有数据：跳到当月复盘
        onMonthClick(m)
      } else {
        // 断档月：跳到该月记账页补录
        onMonthFill?.(m)
      }
    }
    zr.on('click', handler)
    return () => { zr.off('click', handler) }
  }, [onMonthClick, onMonthFill])

  return (
    <EChart
      option={option}
      style={{ height: 250, cursor: onMonthClick ? 'pointer' : 'default' }}
      onChartReady={(c) => { chartRef.current = c }}
      onEvents={{
        // 图例点击后同步回 state，否则下一次 option 重算会把用户的选择重置掉
        legendselectchanged: (p: { selected: Record<string, boolean> }) => {
          setAuxVisible({
            asset: !!p.selected[t('chart.asset')],
            liability: !!p.selected[t('chart.liability')],
          })
        },
      }}
    />
  )
}
