import { useMemo, useState } from 'react'
import Decimal from 'decimal.js'
import { ChevronRight } from 'lucide-react'
import type { Account, SubAccount, Snapshot, ExchangeRate, MonthlyReview } from '@/types'
import { summarizeMonth, formatMoney, pctChange, allMonths, nearestPriorMonth } from '@/lib/money'
import { formatMonth, formatMonthShort } from '@/lib/date'
import NetChangeBreakdown from '@/components/NetChangeBreakdown'
import { useTranslation } from '@/lib/i18n'

interface Props {
  accounts: Account[]
  subAccounts?: SubAccount[]
  snapshots: Snapshot[]
  rates: ExchangeRate[]
  reviews: MonthlyReview[]
  year: string
  base: string
  hide: boolean
  invert: boolean
  tagKeys: Record<string, string>
  onSelectMonth: (month: string) => void
}

/**
 * 年度复盘视图：按自然年汇总净资产变化、最佳/最大回撤月份、全年净增额去向
 * 以及全年复盘标签统计与笔记时间线。
 */
export default function AnnualReviewSection({
  accounts,
  subAccounts = [],
  snapshots,
  rates,
  reviews,
  year,
  base,
  hide,
  invert,
  tagKeys,
  onSelectMonth,
}: Props) {
  const { t } = useTranslation()
  const [selectedTag, setSelectedTag] = useState<string>('')

  const { yearMonths, startMonth, endMonth, endNet, annualDelta, annualPct, bestMonth, worstMonth } = useMemo(() => {
    const allDataMonths = allMonths(snapshots)
    const ym = allDataMonths.filter((m) => m.startsWith(`${year}-`))
    const end = ym[ym.length - 1] ?? null
    const priorBeforeYear = nearestPriorMonth(snapshots, `${year}-01`)
    const start = priorBeforeYear ?? (ym.length >= 2 ? ym[0] : null)

    const netOf = (m: string) => summarizeMonth(accounts, snapshots, rates, m, base, subAccounts).networth
    const eNet = end ? netOf(end) : new Decimal(0)
    const sNet = start ? netOf(start) : null
    const delta = sNet !== null && end && start !== end ? eNet.sub(sNet) : null
    const pct = sNet !== null && delta !== null ? pctChange(eNet, sNet) : null

    let best: { month: string; delta: Decimal } | null = null
    let worst: { month: string; delta: Decimal } | null = null

    for (const m of ym) {
      const idx = allDataMonths.indexOf(m)
      if (idx <= 0) continue
      const prevM = allDataMonths[idx - 1]
      const mDelta = netOf(m).sub(netOf(prevM))
      if (!best || mDelta.gt(best.delta)) best = { month: m, delta: mDelta }
      if (mDelta.lt(0) && (!worst || mDelta.lt(worst.delta))) worst = { month: m, delta: mDelta }
    }

    return {
      yearMonths: ym,
      startMonth: start,
      endMonth: end,
      endNet: eNet,
      annualDelta: delta,
      annualPct: pct,
      bestMonth: best,
      worstMonth: worst,
    }
  }, [accounts, subAccounts, snapshots, rates, year, base])

  const { tagStats, yearReviews } = useMemo(() => {
    const counts = new Map<string, number>()
    const list = reviews
      .filter((r) => r.month.startsWith(`${year}-`) && (r.note.trim() !== '' || r.tags.length > 0))
      .sort((a, b) => (a.month < b.month ? 1 : -1))
    for (const r of list) {
      for (const tag of r.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1)
      }
    }
    const stats = [...counts.entries()].sort((a, b) => b[1] - a[1])
    return { tagStats: stats, yearReviews: list }
  }, [reviews, year])

  const filteredReviews = useMemo(() => {
    if (!selectedTag) return yearReviews
    return yearReviews.filter((r) => r.tags.includes(selectedTag))
  }, [yearReviews, selectedTag])

  const toneClass = (v: Decimal) => {
    if (v.isZero()) return 'text-slate-400'
    const up = v.gt(0)
    return invert
      ? (up ? 'text-green-500' : 'text-red-500')
      : (up ? 'text-red-500' : 'text-green-500')
  }

  const translateTag = (tag: string) => (tagKeys[tag] ? t(tagKeys[tag]) : tag)

  if (!endMonth) {
    return (
      <div className="card p-8 text-center text-sm text-slate-400">
        {t('review.no_data')}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* 年度净资产总览卡 */}
      <div className="card p-5 text-center">
        <div className="text-sm text-slate-500 mb-1">
          {t('review.annual_net_worth', { month: formatMonth(endMonth) })}
        </div>
        <div className="text-4xl font-bold tabular-nums mb-2">
          {formatMoney(endNet, base, hide)}
        </div>
        {annualDelta !== null ? (
          <div className={`inline-flex items-center gap-1.5 text-sm font-medium ${toneClass(annualDelta)}`}>
            {annualDelta.gte(0) ? '↑ +' : '↓ '}
            {formatMoney(annualDelta, base, hide)}
            {annualPct !== null && ` (${annualDelta.gte(0) ? '+' : ''}${annualPct.toFixed(1)}%)`}
            {startMonth && (
              <span className="text-slate-400 font-normal">
                {formatMonth(startMonth)} → {formatMonth(endMonth)}
              </span>
            )}
          </div>
        ) : (
          <div className="text-xs text-slate-400">{t('review.annual_need_two')}</div>
        )}

        <div className="grid grid-cols-3 gap-2 mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 text-left">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
            <div className="text-[11px] text-slate-400">{t('review.annual_recorded')}</div>
            <div className="text-sm font-semibold mt-1 tabular-nums">
              {t('review.annual_recorded_val', { count: yearMonths.length })}
            </div>
          </div>
          <button
            type="button"
            disabled={!bestMonth}
            onClick={() => bestMonth && onSelectMonth(bestMonth.month)}
            className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 text-left hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-60 disabled:cursor-default"
          >
            <div className="text-[11px] text-slate-400">{t('review.best_month')}</div>
            {bestMonth ? (
              <>
                <div className="text-sm font-semibold mt-1">{formatMonthShort(bestMonth.month)}</div>
                <div className={`text-[11px] tabular-nums ${toneClass(bestMonth.delta)}`}>
                  {bestMonth.delta.gte(0) ? '+' : ''}{formatMoney(bestMonth.delta, base, hide)}
                </div>
              </>
            ) : (
              <div className="text-sm font-semibold mt-1 text-slate-400">—</div>
            )}
          </button>
          <button
            type="button"
            disabled={!worstMonth}
            onClick={() => worstMonth && onSelectMonth(worstMonth.month)}
            className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 text-left hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-60 disabled:cursor-default"
          >
            <div className="text-[11px] text-slate-400">{t('review.worst_month')}</div>
            {worstMonth ? (
              <>
                <div className="text-sm font-semibold mt-1">{formatMonthShort(worstMonth.month)}</div>
                <div className={`text-[11px] tabular-nums ${toneClass(worstMonth.delta)}`}>
                  {formatMoney(worstMonth.delta, base, hide)}
                </div>
              </>
            ) : (
              <div className="text-sm font-semibold mt-1 text-slate-400">—</div>
            )}
          </button>
        </div>
      </div>

      {/* 全年净增额去向（含汇率拆分与下钻） */}
      {startMonth && endMonth && startMonth !== endMonth && (
        <div className="card p-4">
          <NetChangeBreakdown
            accounts={accounts}
            subAccounts={subAccounts}
            snapshots={snapshots}
            rates={rates}
            month={endMonth}
            priorMonth={startMonth}
            base={base}
            hide={hide}
            invert={invert}
            maxRows={8}
          />
        </div>
      )}

      {/* 全年标签与复盘笔记 */}
      <div className="card p-4">
        <h2 className="font-semibold text-sm mb-3">{t('review.annual_tags_notes')}</h2>
        {yearReviews.length === 0 ? (
          <div className="py-6 text-center text-sm text-slate-400">{t('review.annual_no_notes')}</div>
        ) : (
          <>
            {tagStats.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-3">
                <button
                  type="button"
                  onClick={() => setSelectedTag('')}
                  className={`px-2.5 py-1 rounded-full text-xs transition-colors ${
                    selectedTag === ''
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {t('review.all_tags')}
                </button>
                {tagStats.map(([tag, count]) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSelectedTag((cur) => (cur === tag ? '' : tag))}
                    className={`px-2.5 py-1 rounded-full text-xs transition-colors ${
                      selectedTag === tag
                        ? 'bg-brand-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {translateTag(tag)} ×{count}
                  </button>
                ))}
              </div>
            )}
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredReviews.map((r) => (
                <button
                  key={r.month}
                  type="button"
                  onClick={() => onSelectMonth(r.month)}
                  className="w-full py-3 first:pt-1 last:pb-1 text-left flex items-start gap-2 hover:opacity-75 transition-opacity"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        {formatMonth(r.month)}
                      </span>
                      {r.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-full text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                        >
                          {translateTag(tag)}
                        </span>
                      ))}
                    </div>
                    {r.note && (
                      <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 whitespace-pre-wrap break-words">
                        {r.note}
                      </p>
                    )}
                  </div>
                  <ChevronRight size={15} className="text-slate-300 shrink-0 mt-0.5" />
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
