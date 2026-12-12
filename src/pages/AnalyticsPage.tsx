import { useMemo, useState, useRef } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react'
import { useAccounts, useSubAccountsWithReady, useExchangeRates, useSnapshots } from '@/hooks/useData'
import { useSettingsStore } from '@/store/settings'
import { summarizeMonth, formatMoney, allMonths, summarizeMonthByCategory, pctChange, nearestPriorMonth } from '@/lib/money'
import { categoryLabel } from '@/types'
import { currentMonth, prevMonth, nextMonth, formatMonth, addMonths } from '@/lib/date'
import CompositionChart from '@/components/CompositionChart'
import CurrencyComposition from '@/components/CurrencyComposition'
import { currencyDef, currencyName } from '@/lib/currency'
import CategoryTrendChart from '@/components/CategoryTrendChart'
import { FilterDropdown } from '@/components/FilterDropdown'
import BalanceFlowChart from '@/components/BalanceFlowChart'
import NetChangeBarChart from '@/components/NetChangeBarChart'
import { MonthPicker } from '@/components/MonthPicker'
import ComparePage from '@/pages/ComparePage'
import { useSwipeGesture } from '@/hooks/useSwipeGesture'
import { useTranslation } from '@/lib/i18n'
import Decimal from 'decimal.js'

export default function AnalyticsPage() {
  const accounts = useAccounts()
  const { subAccounts } = useSubAccountsWithReady()
  const rates = useExchangeRates()
  const allSnapshots = useSnapshots()
  const { settings } = useSettingsStore()
  const base = settings?.base_currency ?? 'CNY'
  const hide = settings?.privacy_mode ?? false
  const invert = settings?.invert_change_color ?? false
  const [tab, setTab] = useState<'asset' | 'liability'>('asset')
  const [filterCat, setFilterCat] = useState('') // 空 = 全部分类
  const [filterAccount, setFilterAccount] = useState('') // 空 = 全部账户
  const [filterCurrency, setFilterCurrency] = useState('') // 空 = 全部币种
  // 构成图的分组维度：按分类 或 按币种
  const [groupBy, setGroupBy] = useState<'category' | 'currency'>('category')
  // 切换资产/负债时重置筛选，否则筛选项可能不属于当前类型
  const switchTab = (t2: 'asset' | 'liability') => { setTab(t2); setFilterCat(''); setFilterAccount(''); setFilterCurrency('') }
  const [selectedMonth, setSelectedMonth] = useState(currentMonth())
  const [showMonthPicker, setShowMonthPicker] = useState(false)
  const [barRange, setBarRange] = useState<number | 'year' | undefined>(12)
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const activeView = searchParams.get('tab') === 'compare' ? 'compare' : 'structure'
  const switchView = (v: 'structure' | 'compare') =>
    setSearchParams(v === 'compare' ? { tab: 'compare' } : {}, { replace: true })
  const { t } = useTranslation()

  // 趋势图要画完整历史。此前按「选中月 / 上月 / 12 个月前 / 年初」裁剪快照，
  // 导致堆积图只剩两三个数据点（其余月份根本没查出来），所以这里直接用全量。
  // 页面本来就需要 allSnapshots 来定位首个数据月，没有额外开销。
  const snapshots = allSnapshots

  // 币种下拉的选项：有子账户时按子账户币种取，否则回退到主账户币种
  const currencyOptions = useMemo(() => {
    const set = new Set<string>()
    if (subAccounts.length > 0) for (const s of subAccounts) set.add(s.currency)
    else for (const a of accounts) set.add(a.currency)
    return [...set].sort()
  }, [accounts, subAccounts])

  /**
   * 币种筛选直接过滤快照，四个图共用同一份数据源。
   * 不做在组件内部，是为了避免「构成图筛了、趋势图没筛」这类各算各的。
   */
  const filteredSnapshots = useMemo(() => {
    if (!filterCurrency) return snapshots
    // 币种在录入时冻结进快照；旧数据没有该字段时回落到子账户/账户当前币种
    const curOf = new Map<string, string>()
    for (const s of subAccounts) curOf.set(`${s.account_id}|${s.id}`, s.currency)
    for (const a of accounts) curOf.set(a.id, a.currency)
    return snapshots.filter((s) => {
      const c = s.currency ?? (s.sub_account_id
        ? curOf.get(`${s.account_id}|${s.sub_account_id}`)
        : curOf.get(s.account_id))
      return c === filterCurrency
    })
  }, [snapshots, filterCurrency, subAccounts, accounts])

  /**
   * 筛选到某个币种、但该月（含此前各月）都没有它的汇率时，构成图会是空的。
   * 那种情况下「本月没有数据」的提示是错的——真实原因是缺汇率，得说清楚。
   */
  const filterCurrencyLacksRate = useMemo(() => {
    if (!filterCurrency || filterCurrency === base) return false
    return !rates.some((r) => r.currency === filterCurrency && r.month <= selectedMonth)
  }, [filterCurrency, base, rates, selectedMonth])

  const current = useMemo(() => summarizeMonth(accounts, snapshots, rates, selectedMonth, base, subAccounts), [accounts, snapshots, rates, selectedMonth, base])

  // KPI 计算：同比（12 个月前）、本月最佳分类（对比最近上一个有效月）
  const priorMonthKey = useMemo(() => nearestPriorMonth(snapshots, selectedMonth), [snapshots, selectedMonth])
  const yoyM = addMonths(selectedMonth, -12)
  const monthSet = useMemo(() => new Set(allMonths(snapshots)), [snapshots])
  const hasYoy = monthSet.has(yoyM)
  const priorLabel = priorMonthKey === prevMonth(selectedMonth)
    ? t('analytics.kpi_mom_short')
    : priorMonthKey
      ? t('dashboard.compare_with', { month: priorMonthKey.slice(5) })
      : t('analytics.kpi_mom_short')
  // 稳定的最早数据月份：取自全库快照，而非随选中月移动的窗口，
  // 避免 goPrev 的下界随窗口自我锁死（例如起始月无数据时回退一步即被永久锁住）。
  const firstDataMonth = useMemo(() => allMonths(allSnapshots)[0], [allSnapshots])

  const yoySum = useMemo(() => summarizeMonth(accounts, snapshots, rates, yoyM, base, subAccounts), [accounts, snapshots, rates, yoyM, base, subAccounts])

  const yoyChange = current.networth.sub(yoySum.networth)
  const yoyPct = pctChange(current.networth, yoySum.networth)

  // 环比：与自然上一个月直接对比（「最近一个有效月」那是最佳分类的口径，两者不要混用）
  const momM = prevMonth(selectedMonth)
  const hasMom = monthSet.has(momM)
  const momSum = useMemo(() => summarizeMonth(accounts, snapshots, rates, momM, base, subAccounts), [accounts, snapshots, rates, momM, base, subAccounts])
  const momChange = current.networth.sub(momSum.networth)
  const momPct = pctChange(current.networth, momSum.networth)

  const bestCategory = useMemo(() => {
    if (!priorMonthKey) return null
    const curA = summarizeMonthByCategory(accounts, snapshots, rates, selectedMonth, base, 'asset', subAccounts)
    const prevA = summarizeMonthByCategory(accounts, snapshots, rates, priorMonthKey, base, 'asset', subAccounts)
    const curL = summarizeMonthByCategory(accounts, snapshots, rates, selectedMonth, base, 'liability', subAccounts)
    const prevL = summarizeMonthByCategory(accounts, snapshots, rates, priorMonthKey, base, 'liability', subAccounts)
    const cats = new Set<string>([...curA.keys(), ...prevA.keys(), ...curL.keys(), ...prevL.keys()])
    const ZERO = new Decimal(0)
    let best: { key: string; net: Decimal } | null = null
    for (const c of cats) {
      const assetDelta = (curA.get(c) ?? ZERO).sub(prevA.get(c) ?? ZERO)
      const liabDelta = (curL.get(c) ?? ZERO).sub(prevL.get(c) ?? ZERO)
      const net = assetDelta.sub(liabDelta) // 负债增加会拖累净值，故扣减
      if (net.gt(0) && (!best || net.gt(best.net))) best = { key: c, net }
    }
    return best
  }, [accounts, snapshots, rates, selectedMonth, priorMonthKey, base, subAccounts])

  // 页面级焦点筛选选项：分类（按当前 type 汇总排序）与账户（当前 type 且有数据）
  const focusCatOptions = useMemo(() => {
    const map = new Map<string, Decimal>()
    for (const m of allMonths(snapshots)) {
      summarizeMonthByCategory(accounts, snapshots, rates, m, base, tab, subAccounts).forEach((v, c) =>
        map.set(c, (map.get(c) ?? new Decimal(0)).add(v)),
      )
    }
    return [...map.keys()].sort((a, b) => map.get(b)!.minus(map.get(a)!).toNumber())
  }, [accounts, snapshots, rates, base, tab, subAccounts])

  const focusAccountOptions = useMemo(() => {
    const present = new Set(filteredSnapshots.map((s) => s.account_id))
    // 选中分类后，账户下拉只列出该分类下的账户：
    // 有子账户时按子账户的分类归属账户，否则按账户自身分类
    let catAccountIds: Set<string> | null = null
    if (filterCat) {
      catAccountIds = new Set()
      if (subAccounts.length > 0) {
        for (const s of subAccounts) {
          if (s.type === tab && s.category === filterCat) catAccountIds.add(s.account_id)
        }
      } else {
        for (const a of accounts) {
          if (a.type === tab && a.category === filterCat) catAccountIds.add(a.id)
        }
      }
    }
    return accounts
      .filter((a) => a.type === tab && present.has(a.id))
      .filter((a) => catAccountIds === null || catAccountIds.has(a.id))
      .sort((a, b) => a.sort_order - b.sort_order)
  }, [accounts, subAccounts, filteredSnapshots, tab, filterCat])

  // 按子账户聚合各账户当月/上月余额（不能直接按主账户键查快照：
  // 多子账户时该键会被覆盖成「最后一个子账户」的余额，导致变动额失真）
  const positive = (v: Decimal) => v.gte(0)
  const changeColorClass = (v: Decimal) => {
    const up = positive(v)
    if (v.isZero()) return 'text-slate-400'
    return invert
      ? (up ? 'text-green-500' : 'text-red-500')
      : (up ? 'text-red-500' : 'text-green-500')
  }

  function goPrev() {
    const pm = prevMonth(selectedMonth)
    if (firstDataMonth && pm < firstDataMonth) return
    setSelectedMonth(pm)
  }
  function goNext() {
    const nm = nextMonth(selectedMonth)
    if (nm <= currentMonth()) setSelectedMonth(nm)
  }

  const swipeRef = useRef<HTMLDivElement>(null)
  useSwipeGesture(swipeRef, {
    onLeft: goNext,
    onRight: goPrev,
  })

  return (
    <div ref={swipeRef} className="px-4 lg:px-8 pt-4 pb-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-baseline gap-3">
          <h1 className="text-2xl font-bold">{t('analytics.title')}</h1>
          {activeView === 'structure' && (
            <Link
              to={`/review/${selectedMonth}`}
              className="text-xs text-brand-600 dark:text-brand-400 hover:underline font-medium"
            >
              {t('analytics.view_review')} →
            </Link>
          )}
        </div>
        {activeView === 'structure' && (
          <div className="flex items-center gap-1">
            <button onClick={goPrev} className="btn-ghost p-1.5"><ChevronLeft size={18} /></button>
            <button
              onClick={() => setShowMonthPicker(true)}
              className="flex items-center gap-1 px-1.5 py-1.5 rounded-xl hover:bg-slate-200/60 dark:hover:bg-slate-800/60 transition-colors group"
            >
              <span className="text-sm font-medium min-w-[4.5em] text-center">{formatMonth(selectedMonth)}</span>
              <ChevronDown size={14} className="text-slate-400 group-hover:text-brand-500 transition-colors" />
            </button>
            <button onClick={goNext} disabled={selectedMonth >= currentMonth()} className="btn-ghost p-1.5 disabled:opacity-30"><ChevronRight size={18} /></button>
          </div>
        )}
      </div>

      {/* 二级分段切换：结构与趋势 / 两月对比 */}
      <div className="flex items-center rounded-xl bg-slate-100 dark:bg-slate-800 p-1 mb-4">
        <button
          onClick={() => switchView('structure')}
          className={`flex-1 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            activeView === 'structure'
              ? 'bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 shadow-sm'
              : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          {t('analytics.tab_structure')}
        </button>
        <button
          onClick={() => switchView('compare')}
          className={`flex-1 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            activeView === 'compare'
              ? 'bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 shadow-sm'
              : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
        >
          {t('analytics.tab_compare')}
        </button>
      </div>

      {activeView === 'compare' ? (
        <ComparePage embedded />
      ) : (
        <>

      {/* KPI 条：环比 / 同比 / 本月最佳分类 */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
        <div className="card p-4">
          <div className="text-xs text-slate-500">{t('analytics.kpi_mom')}</div>
          <div className={`text-xl font-bold mt-1 tabular-nums ${changeColorClass(momChange)}`}>
            {hasMom && momPct ? `${momPct.gte(0) ? '+' : ''}${momPct.toFixed(1)}%` : '—'}
          </div>
          <div className="text-xs text-slate-400 mt-1 tabular-nums">
            {hasMom ? `${momChange.gte(0) ? '+' : ''}${formatMoney(momChange, base, hide)}` : t('analytics.kpi_no_data')}
          </div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-slate-500">{t('analytics.kpi_yoy')}</div>
          <div className={`text-xl font-bold mt-1 tabular-nums ${changeColorClass(yoyChange)}`}>
            {hasYoy && yoyPct ? `${yoyPct.gte(0) ? '+' : ''}${yoyPct.toFixed(1)}%` : '—'}
          </div>
          <div className="text-xs text-slate-400 mt-1 tabular-nums">
            {hasYoy ? `${yoyChange.gte(0) ? '+' : ''}${formatMoney(yoyChange, base, hide)}` : t('analytics.kpi_no_data')}
          </div>
        </div>
        <div className="card p-4 col-span-2 lg:col-span-1">
          <div className="text-xs text-slate-500">{t('analytics.kpi_best_category')}</div>
          <div className="text-xl font-bold mt-1 truncate">
            {bestCategory ? categoryLabel(bestCategory.key) : t('analytics.kpi_best_none')}
          </div>
          <div className={`text-xs mt-1 tabular-nums ${changeColorClass(bestCategory ? bestCategory.net : new Decimal(0))}`}>
            {bestCategory ? (
              <>
                {bestCategory.net.gte(0) ? '+' : ''}{formatMoney(bestCategory.net, base, hide)}
                <span className="text-slate-400 ml-1">{priorLabel}</span>
              </>
            ) : ''}
          </div>
        </div>
      </div>

      {/* 月度净变动柱状图：看每月攒钱/回撤节奏，点击柱子跳当月复盘 */}
      <div className="card p-4 mb-4">
        <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
          <div className="flex items-baseline gap-2">
            <h2 className="font-semibold text-sm">{t('net_change_bar.title')}</h2>
            <span className="text-[10px] text-slate-400">{t('net_change_bar.click_hint')}</span>
          </div>
          <div className="flex gap-1 text-xs">
            {[
              { l: t('dashboard.last_12_months'), v: 12 as const },
              { l: t('dashboard.this_year'), v: 'year' as const },
              { l: t('dashboard.all_time'), v: undefined },
            ].map((r) => (
              <button
                key={r.l}
                onClick={() => setBarRange(r.v)}
                className={`px-2 py-0.5 rounded-lg ${
                  barRange === r.v
                    ? 'bg-brand-100 dark:bg-brand-900 text-brand-600'
                    : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {r.l}
              </button>
            ))}
          </div>
        </div>
        <NetChangeBarChart
          accounts={accounts}
          subAccounts={subAccounts}
          snapshots={snapshots}
          rates={rates}
          base={base}
          hide={hide}
          invertColor={invert}
          range={barRange}
          onMonthClick={(m) => navigate(`/review/${m}`)}
        />
      </div>

      {/* 三筛选：分类 / 账户 / 币种。四个图共同跟随，避免「这个筛了那个没筛」 */}
      <div className="flex gap-2 mb-4">
        {/* 始终保留筛选器位置：当前类型（如负债）暂无账户/数据时置灰，避免布局跳动 */}
        <FilterDropdown
          value={filterCat || '__all__'}
          onChange={(v) => { setFilterCat(v === '__all__' ? '' : v); setFilterAccount('') }}
          placeholder={t('category_trend.all_categories')}
          className="flex-1 min-w-0"
          disabled={focusCatOptions.length === 0}
          options={[
            { value: '__all__' as string, label: t('category_trend.all_categories') },
            ...focusCatOptions.map((cat) => ({ value: cat, label: categoryLabel(cat) })),
          ]}
        />
        <FilterDropdown
          value={filterAccount || '__all__'}
          onChange={(v) => setFilterAccount(v === '__all__' ? '' : v)}
          placeholder={t('category_trend.all_accounts')}
          className="flex-1 min-w-0"
          disabled={focusAccountOptions.length === 0}
          options={[
            { value: '__all__' as string, label: t('category_trend.all_accounts') },
            ...focusAccountOptions.map((a) => ({ value: a.id, label: a.name })),
          ]}
        />
        <FilterDropdown
          value={filterCurrency || '__all__'}
          onChange={(v) => {
            setFilterCurrency(v === '__all__' ? '' : v)
            // 选定单一币种后「按币种分组」只剩一块，自动退回按分类
            if (v !== '__all__') setGroupBy('category')
          }}
          placeholder={t('currency.all')}
          className="flex-1 min-w-0"
          disabled={currencyOptions.length <= 1}
          options={[
            { value: '__all__' as string, label: t('currency.all') },
            ...currencyOptions.map((c) => ({ value: c, label: `${c} · ${currencyName(currencyDef(c))}` })),
          ]}
        />
      </div>

      <div className="card p-4 mb-4">
        <div className="flex items-center gap-2 mb-3">
          <div className="flex gap-2 flex-1">
            <button
              onClick={() => switchTab('asset')}
              className={`flex-1 py-2 rounded-xl text-sm font-medium ${tab === 'asset' ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}
            >{t('dashboard.assets_total')}</button>
            <button
              onClick={() => switchTab('liability')}
              className={`flex-1 py-2 rounded-xl text-sm font-medium ${tab === 'liability' ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}
            >{t('dashboard.liabilities_total')}</button>
          </div>
          {/* 分组维度：按分类（默认）或按币种 */}
          <div className="flex items-center rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 shrink-0">
            <button
              onClick={() => setGroupBy('category')}
              className={`px-2.5 py-1.5 text-xs rounded-md transition-colors ${groupBy === 'category' ? 'bg-white dark:bg-slate-700 shadow-sm font-medium' : 'text-slate-500'}`}
            >{t('currency.group_category')}</button>
            <button
              onClick={() => setGroupBy('currency')}
              disabled={!!filterCurrency}
              title={filterCurrency ? t('currency.group_hint') : undefined}
              className={`px-2.5 py-1.5 text-xs rounded-md transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${groupBy === 'currency' ? 'bg-white dark:bg-slate-700 shadow-sm font-medium' : 'text-slate-500'}`}
            >{t('currency.group_currency')}</button>
          </div>
        </div>
        {groupBy === 'currency' ? (
          <CurrencyComposition
            accounts={accounts}
            subAccounts={subAccounts}
            snapshots={filteredSnapshots}
            rates={rates}
            month={selectedMonth}
            base={base}
            hide={hide}
            type={tab}
          />
        ) : (
          <>
            {filterCurrencyLacksRate && (
              <div className="mb-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-900/40 px-3 py-2 text-[11px] text-amber-700 dark:text-amber-300 flex items-baseline gap-2">
                <span className="flex-1">{t('currency.filter_missing_rate', { currency: filterCurrency })}</span>
                <Link to="/settings/rates" className="underline underline-offset-2 shrink-0">
                  {t('currency.missing_action')}
                </Link>
              </div>
            )}
            <CompositionChart accounts={accounts} subAccounts={subAccounts} snapshots={filteredSnapshots} rates={rates} month={selectedMonth} base={base} hide={hide} type={tab} focusCat={filterCat} focusAccount={filterAccount} onClearFocus={() => { setFilterCat(''); setFilterAccount('') }} />
          </>
        )}
      </div>

      {/* 以下三张图都建立在分类口径上，币种筛选只缩小取值范围 */}
      <div className="card p-4 mb-4">
        <h2 className="font-semibold text-sm mb-2">{t('analytics.category_trend')}</h2>
        <CategoryTrendChart
          accounts={accounts}
          subAccounts={subAccounts}
          snapshots={filteredSnapshots}
          rates={rates}
          base={base}
          hide={hide}
          type={tab}
          focusCat={filterCat}
          focusAccount={filterAccount}
        />
      </div>

      <div className="card p-4">
        <h2 className="font-semibold text-sm mb-2">{t('analytics.composition_detail')}</h2>
        <BalanceFlowChart
          accounts={accounts}
          subAccounts={subAccounts}
          snapshots={filteredSnapshots}
          rates={rates}
          month={selectedMonth}
          base={base}
          hide={hide}
          type={tab}
          focusCat={filterCat}
          focusAccount={filterAccount}
        />
      </div>

      {/* 月份选择器（与记账页一致） */}
      {showMonthPicker && (
        <MonthPicker
          month={selectedMonth}
          onSelect={setSelectedMonth}
          onClose={() => setShowMonthPicker(false)}
        />
      )}
        </>
      )}
    </div>
  )
}
