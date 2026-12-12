import { useMemo, useState } from 'react'
import Decimal from 'decimal.js'
import type { Account, SubAccount, Snapshot, ExchangeRate } from '@/types'
import { CATEGORIES, categoryLabel } from '@/types'
import { summarizeMonthByCategory, formatMoney } from '@/lib/money'
import { formatMonth } from '@/lib/date'
import { Icon } from '@/components/Icon'
import DivergingBar from '@/components/DivergingBar'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'

interface Props {
  accounts: Account[]
  subAccounts?: SubAccount[]
  snapshots: Snapshot[]
  rates: ExchangeRate[]
  month: string
  priorMonth: string
  base: string
  hide: boolean
  invert?: boolean
  /** 首屏列出的分类数，其余折叠成「其他 N 项」 */
  maxRows?: number
}

type Row = {
  category: string
  thisPct: number
  prevPct: number
  /** 占比变化，单位为百分点 */
  deltaPct: number
}

const ZERO = new Decimal(0)

function sumMap(m: Map<string, Decimal>): Decimal {
  let s = ZERO
  for (const v of m.values()) s = s.add(v)
  return s
}

/**
 * 资产结构变化（双向发散条形图）：
 * 以 0pp 为中轴展示各分类占比的增减（百分点），并列出「上月占比 → 本月占比」。
 */
export default function CompositionShift({
  accounts,
  subAccounts = [],
  snapshots,
  rates,
  month,
  priorMonth,
  base,
  hide,
  invert = false,
  maxRows = 5,
}: Props) {
  const { t } = useTranslation()
  const [expanded, setExpanded] = useState(false)

  const { rows, thisTotal, prevTotal } = useMemo(() => {
    const thisMap = summarizeMonthByCategory(accounts, snapshots, rates, month, base, 'asset', subAccounts)
    const prevMap = summarizeMonthByCategory(accounts, snapshots, rates, priorMonth, base, 'asset', subAccounts)
    const thisTotal = sumMap(thisMap)
    const prevTotal = sumMap(prevMap)

    const keys = new Set<string>([...thisMap.keys(), ...prevMap.keys()])
    const out: Row[] = []
    for (const category of keys) {
      const cur = thisMap.get(category) ?? ZERO
      const prev = prevMap.get(category) ?? ZERO
      const thisPct = thisTotal.isZero() ? 0 : cur.div(thisTotal).mul(100).toNumber()
      const prevPct = prevTotal.isZero() ? 0 : prev.div(prevTotal).mul(100).toNumber()
      // 两个月都不到 0.05% 的分类不占一行，否则全是 0.0% 的噪声
      if (thisPct < 0.05 && prevPct < 0.05) continue
      out.push({ category, thisPct, prevPct, deltaPct: thisPct - prevPct })
    }
    // 按占比挪动幅度排序 —— 这张图要回答的是「结构变了多少」，不是「谁最大」
    out.sort((a, b) => Math.abs(b.deltaPct) - Math.abs(a.deltaPct))
    return { rows: out, thisTotal, prevTotal }
  }, [accounts, subAccounts, snapshots, rates, month, priorMonth, base])

  const visible = expanded ? rows : rows.slice(0, maxRows)
  const rest = expanded ? [] : rows.slice(maxRows)
  const restPrev = rest.reduce((s, r) => s + r.prevPct, 0)
  const restThis = rest.reduce((s, r) => s + r.thisPct, 0)
  const restDelta = rest.reduce((s, r) => s + r.deltaPct, 0)

  const maxAbsDelta = rows.reduce((m, r) => Math.max(m, Math.abs(r.deltaPct)), 0)

  const tone = (d: number) => {
    if (Math.abs(d) < 0.05) return { text: 'text-slate-400', bar: '#94a3b8' }
    const warm = invert ? d < 0 : d > 0
    return warm ? { text: 'text-red-500', bar: '#ef4444' } : { text: 'text-green-500', bar: '#10b981' }
  }

  const deltaText = (d: number) => {
    const v = Math.abs(d) < 0.05 ? 0 : d
    return `${v > 0 ? '+' : ''}${v.toFixed(1)}${t('composition_shift.pp')}`
  }

  const period = `${formatMonth(priorMonth)} → ${formatMonth(month)}`

  return (
    <div>
      <div className="flex items-baseline justify-between mb-1">
        <h2 className="font-semibold text-sm">{t('composition_shift.title')}</h2>
        <span className="text-[11px] text-slate-400 tabular-nums">{period}</span>
      </div>

      {rows.length === 0 ? (
        <div className="py-6 text-center text-sm text-slate-400">{t('composition_shift.no_data')}</div>
      ) : (
        <>
          <div className="text-xs text-slate-400 mb-3 tabular-nums flex items-center gap-1.5 flex-wrap">
            <span>{formatMoney(prevTotal, base, hide)}</span>
            <span>→</span>
            <span className="text-slate-600 dark:text-slate-300 font-medium">{formatMoney(thisTotal, base, hide)}</span>
          </div>

          <div className="space-y-3">
            {visible.map((r) => {
              const def = CATEGORIES.find((c) => c.key === r.category)
              const c = tone(r.deltaPct)
              return (
                <div key={r.category} className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-slate-100 dark:bg-slate-800 shrink-0">
                    <Icon
                      name={def?.icon ?? 'circle-dot'}
                      size={14}
                      className="text-slate-500 dark:text-slate-400"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm truncate">{categoryLabel(r.category)}</span>
                      <span
                        className={`text-sm font-medium tabular-nums shrink-0 ${c.text}`}
                        title={t('composition_shift.pp_hint')}
                      >
                        {deltaText(r.deltaPct)}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 tabular-nums">
                      <span>{r.prevPct.toFixed(1)}%</span>
                      <span> → </span>
                      <span className="text-slate-500 dark:text-slate-300">{r.thisPct.toFixed(1)}%</span>
                    </div>
                    <DivergingBar value={r.deltaPct} maxAbs={maxAbsDelta} color={c.bar} className="mt-1.5" />
                  </div>
                </div>
              )
            })}

            {rest.length > 0 && (
              <button
                type="button"
                onClick={() => setExpanded(true)}
                className="flex items-center gap-2.5 w-full text-left hover:opacity-75 transition-opacity"
              >
                <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-slate-100 dark:bg-slate-800 shrink-0">
                  <Icon name="circle-dot" size={14} className="text-slate-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm truncate text-slate-500">
                      {t('composition_shift.other', { count: rest.length })}
                    </span>
                    <span className={`text-sm font-medium tabular-nums shrink-0 ${tone(restDelta).text}`}>
                      {deltaText(restDelta)}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 tabular-nums">
                    <span>{restPrev.toFixed(1)}%</span>
                    <span> → </span>
                    <span>{restThis.toFixed(1)}%</span>
                  </div>
                  <DivergingBar value={restDelta} maxAbs={maxAbsDelta} color={tone(restDelta).bar} className="mt-1.5" />
                </div>
                <ChevronDown size={14} className="text-slate-300 shrink-0" />
              </button>
            )}

            {expanded && rows.length > maxRows && (
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
              >
                <ChevronUp size={12} /> {t('composition_shift.collapse')}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  )
}
