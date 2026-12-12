import EChart from '@/components/EChart'
import { useMemo, useState, useEffect, useRef } from 'react'
import type { Account, SubAccount, Snapshot, ExchangeRate } from '@/types'
import { rateFor, buildSnapshotMap, formatMoney } from '@/lib/money'
import { chartColorAt } from '@/lib/palette'
import { currencyDef, currencyName } from '@/lib/currency'
import { categoryLabel, subAccountIcon, subAccountColor, isNoColor } from '@/types'
import { Icon } from '@/components/Icon'
import { Link } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'
import Decimal from 'decimal.js'

interface Props {
  accounts: Account[]
  subAccounts?: SubAccount[]
  snapshots: Snapshot[]
  rates: ExchangeRate[]
  month: string
  base: string
  hide: boolean
  type?: 'asset' | 'liability'
  /** 首层按什么分组：分类（默认）或币种 */
  groupBy?: 'category' | 'currency'
  focusCat?: string | null
  focusAccount?: string | null
  onClearFocus?: () => void
  /** 下钻状态变化：外部据此决定是否展示「缺汇率影响占比」这类首层提示 */
  onDrillChange?: (drilled: boolean) => void
}

export default function CompositionChart({ accounts, subAccounts = [], snapshots, rates, month, base, hide, type = 'asset', groupBy = 'category', focusCat, focusAccount, onClearFocus, onDrillChange }: Props) {
  const { t } = useTranslation()
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const hasSubs = subAccounts.length > 0
  const isCurrency = groupBy === 'currency'

  // 双筛选：分类焦点直接下钻；账户焦点下钻到其所属分类并高亮该账户
  // 币种分组下这两个焦点不适用（分析页的币种视图由 CurrencyComposition 承担）
  const focusAccountId = focusAccount || null
  const focusCategory = isCurrency
    ? null
    : focusCat || (focusAccount ? accounts.find((a) => a.id === focusAccount)?.category ?? null : null)
  /** 当前下钻的分组键：分类模式下是分类 key，币种模式下是币种代码 */
  const drilledKey = focusCategory ?? selectedCategory

  // 回调放进 ref，避免外部传内联函数时每次渲染都触发一次通知
  const drillCbRef = useRef(onDrillChange)
  drillCbRef.current = onDrillChange
  useEffect(() => { drillCbRef.current?.(!!drilledKey) }, [drilledKey])

  const accountMap = useMemo(() => {
    const m = new Map<string, Account>()
    for (const a of accounts) m.set(a.id, a)
    return m
  }, [accounts])

  const { catData } = useMemo(() => {
    // original 只在币种分组下有意义（同一币种内可以直接相加），用于 tooltip 展示原币与汇率
    const catMap = new Map<string, { value: Decimal; original: Decimal; name: string }>()
    const snapMap = buildSnapshotMap(snapshots)
    const units = hasSubs ? subAccounts : accounts
    for (const unit of units) {
      if (unit.type !== type || unit.archived || !unit.include_in_networth) continue
      const accId = hasSubs ? (unit as SubAccount).account_id : (unit as Account).id
      const subId = hasSubs ? (unit as SubAccount).id : undefined
      const snapKey = subId ? `${accId}|${month}|${subId}` : `${unit.id}|${month}`
      const snap = subId
        ? snapMap.get(snapKey)
        : snapMap.get(snapKey) ?? snapMap.get(`${accId}|${month}`)
      if (!snap) continue
      const currency = snap.currency ?? unit.currency
      const rate = rateFor(rates, currency, month, base)
      if (!rate) continue
      const val = new Decimal(snap.balance).mul(rate)
      const key = isCurrency ? currency : unit.category
      const name = isCurrency ? `${currencyName(currencyDef(currency))} ${currency}` : categoryLabel(unit.category)
      const prev = catMap.get(key)
      catMap.set(key, {
        value: (prev?.value ?? new Decimal(0)).add(val),
        original: (prev?.original ?? new Decimal(0)).add(new Decimal(snap.balance)),
        name,
      })
    }
    const data = [...catMap.entries()]
      .map(([key, v]) => ({
        name: v.name,
        value: v.value.toNumber(),
        key,
        original: isCurrency ? v.original.toNumber() : undefined,
      }))
      .filter((d) => d.value > 0)
      .sort((a, b) => b.value - a.value)
    return { catData: data }
  }, [accounts, subAccounts, hasSubs, snapshots, rates, month, base, type, isCurrency])

  const { itemList, zeroCount } = useMemo(() => {
    if (!drilledKey) return { itemList: [], zeroCount: 0 }
    const snapMap = buildSnapshotMap(snapshots)
    const list: { id: string; name: string; accountId: string; value: Decimal; icon: string; color: string }[] = []
    const zeroAccounts = new Set<string>()
    const units = hasSubs ? subAccounts : accounts
    for (const unit of units) {
      if (unit.type !== type || unit.archived || !unit.include_in_networth) continue
      const accId = hasSubs ? (unit as SubAccount).account_id : (unit as Account).id
      const subId = hasSubs ? (unit as SubAccount).id : undefined
      const snapKey = subId ? `${accId}|${month}|${subId}` : `${unit.id}|${month}`
      const snap = subId
        ? snapMap.get(snapKey)
        : snapMap.get(snapKey) ?? snapMap.get(`${accId}|${month}`)
      if (!snap) continue
      const currency = snap.currency ?? unit.currency
      const rate = rateFor(rates, currency, month, base)
      if (!rate) continue
      // 先判定是否属于当前下钻的分组，再做后续取值（币种模式下 currency 取自快照）
      if (isCurrency ? currency !== drilledKey : unit.category !== drilledKey) continue
      const account = accountMap.get(accId)
      // 明细是跨主账户平铺的，名字必须带主账户：「活期」「余额」这类通用名很常见，
      // 只显示子账户名就会出现几行一模一样的标签，金额不同却分不清是谁的。
      const ownName = hasSubs
        ? ((unit as SubAccount).name || categoryLabel(unit.category))
        : (unit as Account).name
      const name = hasSubs && account?.name && account.name !== ownName
        ? `${account.name} · ${ownName}`
        : ownName
      const icon = hasSubs ? subAccountIcon(unit as SubAccount, account?.icon) : (unit as Account).icon
      // 明细是列表徽标，不是图表扇区：这里保留「无色」原值，交给渲染层用中性底色，
      // 不能走 resolveChartColor（它会把 transparent 兜底成蓝色，让无色账户全变蓝）
      const color = hasSubs ? subAccountColor(unit as SubAccount, account?.color) : (unit as Account).color
      // 币种模式下各笔已是同一币种，直接用原币金额（不经汇率），避免汇率误差叠加
      const value = isCurrency ? new Decimal(snap.balance) : new Decimal(snap.balance).mul(rate)
      // 余额为 0 的账户不进明细：它对占比没有任何贡献，只会让列表堆满 ¥0.00；
      // 数量单独提示，避免用户误以为「账户丢了」。
      if (value.isZero()) {
        zeroAccounts.add(accId)
        continue
      }
      list.push({ id: unit.id, name, accountId: accId, value, icon, color })
    }
    return { itemList: list.sort((a, b) => b.value.toNumber() - a.value.toNumber()), zeroCount: zeroAccounts.size }
  }, [drilledKey, accounts, subAccounts, hasSubs, accountMap, snapshots, rates, month, base, type, isCurrency])

  /** 下钻层的金额币种：币种模式用该币种原币，分类模式折算为基准币种 */
  const itemCurrency = isCurrency && drilledKey ? drilledKey : base

  const categoryTotal = itemList.reduce((s, x) => s + x.value.toNumber(), 0)

  const pieOption = useMemo(() => {
    const data = catData.map((d, i) => ({ ...d, itemStyle: { color: chartColorAt(i) } }))
    return {
      tooltip: {
        formatter: (p: {
          name: string
          value: number
          percent: number
          data?: { key?: string; original?: number }
        }) => {
          const head = `<b>${p.name}</b><br/>${hide ? '****' : formatMoney(p.value, base)} (${p.percent}%)`
          const orig = p.data?.original
          const code = p.data?.key
          // 币种分组下补一行原币与汇率：折算后的数字看不出「我到底有多少美元」
          if (!isCurrency || orig == null || !code || orig === 0) return head
          const detail = `${t('currency.original')} ${hide ? '****' : formatMoney(orig, code)} · ${t('currency.rate')} ${(p.value / orig).toFixed(4)}`
          return `${head}<br/><span style="color:#94a3b8">${detail}</span>`
        },
      },
      series: [{
        type: 'pie',
        radius: ['38%', '62%'],
        center: ['50%', '50%'],
        avoidLabelOverlap: true,
        // 小扇区（如占比 <1% 的分类）按真实角度几乎不可见，
        // 给一个最小角度保证可被看见、可 hover、可点击下钻。
        minAngle: 3,
        labelLine: { length: 12, length2: 8, smooth: true },
        itemStyle: { borderRadius: 6, borderColor: 'transparent', borderWidth: 2 },
        data,
        label: {
          show: true,
          fontSize: 11,
          // 所有扇区都显示标签（含占比极小的分类），重叠交给 avoidLabelOverlap 处理
          formatter: (params: { name: string; percent: number }) =>
            `{name|${params.name}}\n{percent|${params.percent}%}`,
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
  }, [catData, base, hide, isCurrency, t])

  if (catData.length === 0) {
    return (
      <div className="py-8 text-center text-slate-400 text-sm">
        {t('composition.no_data_type', { type: t(type === 'asset' ? 'accounts.asset' : 'accounts.liability') })}
      </div>
    )
  }

  if (drilledKey) {
    const backToFocus = !!(focusCat || focusAccount)
    const drillLabel = isCurrency ? `${currencyName(currencyDef(drilledKey))} ${drilledKey}` : categoryLabel(drilledKey)
    return (
      <div>
        <button
          onClick={() => (backToFocus ? onClearFocus?.() : setSelectedCategory(null))}
          className="flex items-center gap-1 text-sm text-brand-600 mb-3 -ml-1"
        >
          <ChevronLeft size={16} /> {drillLabel}
        </button>
        <div className="text-xs text-slate-400 mb-2">{t('composition.total')} {formatMoney(categoryTotal, itemCurrency, hide)}</div>
        <div className="max-h-60 overflow-y-auto">
          {itemList.map((item) => {
            const isFocus = item.accountId === focusAccountId
            const noColor = isNoColor(item.color)
            return (
            <Link
              key={item.id}
              to={`/accounts/${item.accountId}`}
              className={`flex items-center gap-2.5 py-2 border-b border-slate-50 dark:border-slate-800/50 last:border-b-0 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors ${isFocus ? 'bg-brand-50 dark:bg-brand-950/60' : ''}`}
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${noColor ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300' : 'text-white'}`}
                style={noColor ? undefined : { backgroundColor: item.color }}
              >
                <Icon name={item.icon} size={16} />
              </div>
              <div className="flex-1 text-sm truncate">{item.name}</div>
              <div className="text-sm tabular-nums font-medium">{formatMoney(item.value, itemCurrency, hide)}</div>
            </Link>
            )
          })}
        </div>
        {itemList.length === 0 && (
          <div className="py-4 text-center text-slate-400 text-sm">{t('common.no_data')}</div>
        )}
        {zeroCount > 0 && (
          <div className="pt-2 text-[11px] text-slate-400">
            {t('composition.zero_omitted', { count: zeroCount })}
          </div>
        )}
      </div>
    )
  }

  return (
    <div>
      <EChart
        option={pieOption}
        style={{ height: 220 }}
        onEvents={{
          click: (params: { name?: string; data?: { key?: string } }) => {
            const key = params.data?.key
            if (key) setSelectedCategory(key)
          },
        }}
      />
    </div>
  )
}
