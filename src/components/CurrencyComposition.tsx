import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Decimal from 'decimal.js'
import { ChevronLeft, ChevronDown, ChevronUp } from 'lucide-react'
import type { Account, SubAccount, Snapshot, ExchangeRate } from '@/types'
import { categoryLabel } from '@/types'
import { summarizeMonthByCurrency, formatMoney, type CurrencyHolding } from '@/lib/money'
import { currencyDef, currencyName } from '@/lib/currency'
import { chartColorAt } from '@/lib/palette'
import EChart from '@/components/EChart'
import { useTranslation } from '@/lib/i18n'

interface Props {
  accounts: Account[]
  subAccounts?: SubAccount[]
  snapshots: Snapshot[]
  rates: ExchangeRate[]
  month: string
  base: string
  hide: boolean
  type: 'asset' | 'liability'
  /** 首层的资产/负债切换；由外部持有状态，切换时不需要重置下钻 */
  onTypeChange?: (t: 'asset' | 'liability') => void
}

const ZERO = new Decimal(0)

/** 环形图配置：占比用饼图表达，原币/汇率等明细放在 tooltip，不再重复列一遍 */
function ringOption(
  rows: { key: string; name: string; value: number; color: string; detailHtml?: string }[],
  tooltipMoney: (v: number) => string,
) {
  return {
    tooltip: {
      formatter: (p: { dataIndex: number; name: string; value: number; percent: number }) => {
        const extra = rows[p.dataIndex]?.detailHtml
        return `<b>${p.name}</b><br/>${tooltipMoney(p.value)} (${p.percent}%)${extra ? `<br/>${extra}` : ''}`
      },
    },
    series: [{
      type: 'pie',
      radius: ['40%', '64%'],
      center: ['50%', '50%'],
      avoidLabelOverlap: true,
      minAngle: 3,
      labelLine: { length: 10, length2: 8, smooth: true },
      itemStyle: { borderRadius: 6, borderColor: 'transparent', borderWidth: 2 },
      data: rows.map((r) => ({ name: r.name, value: r.value, key: r.key, itemStyle: { color: r.color } })),
      label: {
        show: true,
        formatter: (p: { name: string; percent: number }) => `{name|${p.name}}\n{percent|${p.percent}%}`,
        rich: {
          name: { fontSize: 11, color: 'auto' },
          percent: { fontSize: 10, fontWeight: 'bold', color: 'auto', padding: [2, 0, 0, 0] },
        },
        minMargin: 4,
      },
      emphasis: {
        itemStyle: { shadowBlur: 10, shadowOffsetX: 0, shadowColor: 'rgba(0, 0, 0, 0.2)' },
        scale: true,
        scaleSize: 6,
      },
    }],
  }
}

/**
 * 币种构成：先看「跨币种占比」（折算成基准币种才能相加），
 * 点进某个币种再看「同币种内部占比」（原币直接算，不经过汇率）。
 *
 * 缺汇率的持仓不静默丢弃 —— 单列成提示，否则占比会在用户不知情的情况下失真。
 */
export default function CurrencyComposition({
  accounts,
  subAccounts = [],
  snapshots,
  rates,
  month,
  base,
  hide,
  type,
  onTypeChange,
}: Props) {
  const { t } = useTranslation()
  const [drill, setDrill] = useState<string | null>(null)
  const [openCat, setOpenCat] = useState<string | null>(null)

  const summary = useMemo(
    () => summarizeMonthByCurrency(accounts, snapshots, rates, month, base, type, subAccounts),
    [accounts, snapshots, rates, month, base, type, subAccounts],
  )

  const active = drill ? summary.buckets.find((b) => b.currency === drill) ?? null : null

  /** 下钻层：同币种内部按分类聚合（原币金额，占比以该币种原币合计为分母） */
  const { catRows, zeroCount } = useMemo(() => {
    if (!active) return { catRows: [], zeroCount: 0 }
    const zeroAccounts = new Set<string>()
    const byCat = new Map<string, { amount: Decimal; holdings: CurrencyHolding[] }>()
    for (const h of active.holdings) {
      // 余额为 0 的持仓不进下钻列表：占比为 0，列出只会把明细撑成一片 ¥0
      if (h.balance.isZero()) {
        zeroAccounts.add(h.account_id)
        continue
      }
      const cur = byCat.get(h.category)
      if (cur) {
        cur.amount = cur.amount.add(h.balance)
        cur.holdings.push(h)
      } else {
        byCat.set(h.category, { amount: h.balance, holdings: [h] })
      }
    }
    // 同一账户可能有多个子账户，按账户合并后展示，避免同名行重复
    for (const v of byCat.values()) {
      const byAcc = new Map<string, { name: string; amount: Decimal }>()
      for (const h of v.holdings) {
        const prev = byAcc.get(h.account_id)
        if (prev) prev.amount = prev.amount.add(h.balance)
        else byAcc.set(h.account_id, { name: h.account_name, amount: h.balance })
      }
      v.holdings = [...byAcc.entries()]
        .map(([id, x]) => ({ account_id: id, account_name: x.name, category: '', balance: x.amount, value: ZERO }))
        .sort((a, b) => b.balance.minus(a.balance).toNumber())
    }
    const rows = [...byCat.entries()]
      .map(([category, v]) => ({ category, amount: v.amount, holdings: v.holdings }))
      .sort((a, b) => b.amount.minus(a.amount).toNumber())
    return { catRows: rows, zeroCount: zeroAccounts.size }
  }, [active])

  const money = (v: Decimal, code: string) => formatMoney(v, code, hide)
  const pct = (v: Decimal, total: Decimal) =>
    total.isZero() ? 0 : v.div(total).mul(100).toNumber()

  // ===== 下钻：同币种内部 =====
  if (active) {
    const def = currencyDef(active.currency)
    // 同一币种内部：金额是原币，不经过汇率，占比分母为该币种原币合计
    const catPie = ringOption(
      catRows.map((r, i) => ({
        key: r.category,
        name: categoryLabel(r.category),
        value: r.amount.toNumber(),
        color: chartColorAt(i),
      })),
      (v) => money(new Decimal(v), active.currency),
    )

    return (
      <div>
        <button
          onClick={() => { setDrill(null); setOpenCat(null) }}
          className="flex items-center gap-1 text-sm text-brand-600 mb-2 -ml-1"
        >
          <ChevronLeft size={16} /> {currencyName(def)} {active.currency}
        </button>

        <div className="text-xs text-slate-400 mb-3">
          {t('currency.inside_subtitle')}
        </div>

        <div className="flex items-baseline justify-between mb-1">
          <span className="text-xs text-slate-500">{t('currency.original_total')}</span>
          <span className="text-sm font-semibold tabular-nums">{money(active.original, active.currency)}</span>
        </div>

        <EChart option={catPie} style={{ height: 180 }} />

        <div className="mt-3 space-y-0.5">
          {catRows.map((r, i) => {
            const open = openCat === r.category
            return (
              <div key={r.category}>
                <button
                  onClick={() => setOpenCat(open ? null : r.category)}
                  className="w-full flex items-center gap-2 py-2 border-b border-slate-50 dark:border-slate-800/50 last:border-b-0 text-left"
                >
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: chartColorAt(i) }} />
                  <span className="flex-1 text-sm truncate">{categoryLabel(r.category)}</span>
                  <span className="text-sm text-slate-500 tabular-nums w-12 text-right">
                    {pct(r.amount, active.original).toFixed(1)}%
                  </span>
                  {open
                    ? <ChevronUp size={12} className="text-slate-300 shrink-0" />
                    : <ChevronDown size={12} className="text-slate-300 shrink-0" />}
                </button>

                {open && (
                  <div className="pl-4 pb-1">
                    {r.holdings.map((h) => (
                      <Link
                        key={h.account_id}
                        to={`/accounts/${h.account_id}`}
                        className="flex items-center gap-2 py-1.5 text-xs text-slate-500 hover:text-brand-600 dark:hover:text-brand-400"
                      >
                        <span className="flex-1 truncate">{h.account_name}</span>
                        <span className="tabular-nums">{money(h.balance, active.currency)}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
          {zeroCount > 0 && (
            <div className="pt-1 text-[11px] text-slate-400">
              {t('composition.zero_omitted', { count: zeroCount })}
            </div>
          )}
        </div>
      </div>
    )
  }

  // ===== 首层：跨币种 =====
  const empty = summary.buckets.length === 0 && summary.missing.length === 0

  if (empty) {
    return (
      <div className="py-8 text-center text-slate-400 text-sm">
        {t('composition.no_data_type', { type: t(type === 'asset' ? 'accounts.asset' : 'accounts.liability') })}
      </div>
    )
  }

  const segs = summary.buckets.map((b, i) => {
    const isBase = b.currency === base
    const rate = b.original.isZero() ? ZERO : b.value.div(b.original)
    const detail = [
      `${t('currency.original')} ${money(b.original, b.currency)}`,
      isBase ? t('currency.base_rate') : `${t('currency.rate')} ${rate.toFixed(4)}`,
    ].join(' · ')
    return {
      key: b.currency,
      name: `${currencyName(currencyDef(b.currency))} ${b.currency}`,
      value: b.value.toNumber(),
      color: chartColorAt(i),
      detailHtml: `<span style="color:#94a3b8">${detail}</span>`,
    }
  })
  const curPie = ringOption(segs, (v) => money(new Decimal(v), base))

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold text-sm">{t('currency.title')}</h2>
        {onTypeChange && (
          <div className="flex items-center rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 shrink-0">
            <button
              onClick={() => onTypeChange('asset')}
              className={`px-2.5 py-1 text-xs rounded-md transition-colors ${type === 'asset' ? 'bg-white dark:bg-slate-700 shadow-sm font-medium' : 'text-slate-500'}`}
            >{t('accounts.asset')}</button>
            <button
              onClick={() => onTypeChange('liability')}
              className={`px-2.5 py-1 text-xs rounded-md transition-colors ${type === 'liability' ? 'bg-white dark:bg-slate-700 shadow-sm font-medium' : 'text-slate-500'}`}
            >{t('accounts.liability')}</button>
          </div>
        )}
      </div>
      <p className="text-xs text-slate-400 mt-0.5 mb-3">{t('currency.subtitle')}</p>

      {summary.buckets.length > 0 && (
        <>
          <EChart
            option={curPie}
            style={{ height: 200 }}
            onEvents={{
              click: (params: { data?: { key?: string } }) => {
                const key = params.data?.key
                if (key) { setDrill(key); setOpenCat(null) }
              },
            }}
          />

          <div className="flex items-baseline justify-between mt-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <span className="text-xs text-slate-500">{t('currency.total')}</span>
            <span className="text-sm font-semibold tabular-nums">{money(summary.total, base)}</span>
          </div>
        </>
      )}

      {summary.missing.length > 0 && (
        <div className="mt-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-900/40 p-3">
          <div className="text-xs font-medium text-amber-700 dark:text-amber-300">
            {t('currency.missing_title', { count: summary.missing.length })}
          </div>
          <div className="mt-1.5 space-y-1">
            {summary.missing.map((m) => (
              <div key={`${m.account_id}-${m.currency}`} className="flex items-baseline gap-1.5 text-[11px] text-amber-700/90 dark:text-amber-400/90">
                <span className="truncate">{m.account_name}</span>
                <span className="text-amber-500/70">{m.currency}</span>
                <span className="ml-auto tabular-nums shrink-0">{money(m.balance, m.currency)}</span>
              </div>
            ))}
          </div>
          <Link to="/settings/rates" className="inline-block mt-2 text-[11px] text-amber-700 dark:text-amber-300 underline underline-offset-2">
            {t('currency.missing_action')}
          </Link>
        </div>
      )}
    </div>
  )
}
