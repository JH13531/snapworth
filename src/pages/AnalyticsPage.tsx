import { useMemo, useState, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react'
import { useAccounts, useSubAccountsWithReady, useExchangeRates, useMonthlyReviews, useSnapshots } from '@/hooks/useData'
import { useSettingsStore } from '@/store/settings'
import { summarizeMonth, accountNetChanges, formatMoney, allMonths, assessDebtHealth, summarizeMonthByCategory, pctChange } from '@/lib/money'
import { categoryLabel } from '@/types'
import { currentMonth, prevMonth, nextMonth, formatMonth, addMonths } from '@/lib/date'
import CompositionChart from '@/components/CompositionChart'
import CurrencyComposition from '@/components/CurrencyComposition'
import { currencyDef, currencyName } from '@/lib/currency'
import CategoryTrendChart from '@/components/CategoryTrendChart'
import { FilterDropdown } from '@/components/FilterDropdown'
import BalanceFlowChart from '@/components/BalanceFlowChart'
import DivergingBar from '@/components/DivergingBar'
import { Icon } from '@/components/Icon'
import { MonthPicker } from '@/components/MonthPicker'
import { useSwipeGesture } from '@/hooks/useSwipeGesture'
import { useTranslation } from '@/lib/i18n'
import Decimal from 'decimal.js'

export default function AnalyticsPage() {
  const accounts = useAccounts()
  const { subAccounts } = useSubAccountsWithReady()
  const rates = useExchangeRates()
  const reviews = useMonthlyReviews()
  const allSnapshots = useSnapshots()
  const { settings } = useSettingsStore()
  const navigate = useNavigate()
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
  const [changePage, setChangePage] = useState(0)
  const [changePageSize, setChangePageSize] = useState(5)
  const [changeTab, setChangeTab] = useState<'up' | 'down'>('up')
  const [selectedMonth, setSelectedMonth] = useState(currentMonth())
  const [showMonthPicker, setShowMonthPicker] = useState(false)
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

  // KPI 计算：环比（上月）、同比（12 个月前）、本月最佳分类（对净值的净贡献）
  const prevM = prevMonth(selectedMonth)
  const yoyM = addMonths(selectedMonth, -12)
  const monthSet = useMemo(() => new Set(allMonths(snapshots)), [snapshots])
  const hasPrev = monthSet.has(prevM)
  const hasYoy = monthSet.has(yoyM)
  // 稳定的最早数据月份：取自全库快照，而非随选中月移动的窗口，
  // 避免 goPrev 的下界随窗口自我锁死（例如起始月无数据时回退一步即被永久锁住）。
  const firstDataMonth = useMemo(() => allMonths(allSnapshots)[0], [allSnapshots])

  const prevSum = useMemo(() => summarizeMonth(accounts, snapshots, rates, prevM, base, subAccounts), [accounts, snapshots, rates, prevM, base, subAccounts])
  const yoySum = useMemo(() => summarizeMonth(accounts, snapshots, rates, yoyM, base, subAccounts), [accounts, snapshots, rates, yoyM, base, subAccounts])

  const momChange = current.networth.sub(prevSum.networth)
  const yoyChange = current.networth.sub(yoySum.networth)
  const momPct = pctChange(current.networth, prevSum.networth)
  const yoyPct = pctChange(current.networth, yoySum.networth)

  const bestCategory = useMemo(() => {
    const curA = summarizeMonthByCategory(accounts, snapshots, rates, selectedMonth, base, 'asset', subAccounts)
    const prevA = summarizeMonthByCategory(accounts, snapshots, rates, prevM, base, 'asset', subAccounts)
    const curL = summarizeMonthByCategory(accounts, snapshots, rates, selectedMonth, base, 'liability', subAccounts)
    const prevL = summarizeMonthByCategory(accounts, snapshots, rates, prevM, base, 'liability', subAccounts)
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
  }, [accounts, snapshots, rates, selectedMonth, prevM, base, subAccounts])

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
  const topChanges = useMemo(() => {
    // 算法收在 money.accountNetChanges：与「净增额去向」共用同一套分类-账户两级汇总，
    // 因此各账户贡献之和恒等于净资产变化，可加总核对。
    // filterCat 传入时只统计该分类下的子账户 —— 排行榜因此跟随上方的分类筛选。
    const deltas = accountNetChanges(
      accounts, subAccounts, filteredSnapshots, rates, selectedMonth, prevM, base, filterCat || undefined,
    )
    const rows: { account: typeof accounts[number]; diff: Decimal }[] = []
    for (const a of accounts) {
      if (a.archived || !a.include_in_networth) continue
      const diff = deltas.get(a.id)
      if (!diff || diff.isZero()) continue
      rows.push({ account: a, diff })
    }
    return rows.sort((a, b) => b.diff.abs().minus(a.diff.abs()).toNumber())
  }, [accounts, subAccounts, filteredSnapshots, rates, selectedMonth, prevM, base, filterCat])

  /** 涨/跌两个页签共用一个刻度，否则切换页签后条长不可比 */
  const maxAbsDiff = useMemo(
    () => topChanges.reduce((m, r) => Math.max(m, r.diff.abs().toNumber()), 0),
    [topChanges],
  )

  /** 合计行：与顶部 KPI 的环比对齐（未筛选时应当相等） */
  const totals = useMemo(() => {
    let upCount = 0
    let downCount = 0
    let upSum = new Decimal(0)
    let downSum = new Decimal(0)
    for (const { diff } of topChanges) {
      if (diff.gt(0)) { upCount++; upSum = upSum.add(diff) }
      else { downCount++; downSum = downSum.add(diff) }
    }
    return { upCount, downCount, upSum, downSum, net: upSum.add(downSum) }
  }, [topChanges])

  const filteredChanges = useMemo(() => {
    const filtered = topChanges.filter((x) => (changeTab === 'up' ? x.diff.gt(0) : x.diff.lt(0)))
    return filtered.sort((a, b) => (changeTab === 'up'
      ? b.diff.minus(a.diff).toNumber()
      : a.diff.minus(b.diff).toNumber()))
  }, [topChanges, changeTab])

  const totalChangePages = Math.max(1, Math.ceil(filteredChanges.length / changePageSize))
  const safeChangePage = Math.min(changePage, totalChangePages - 1)
  const paginatedChanges = filteredChanges.slice(safeChangePage * changePageSize, (safeChangePage + 1) * changePageSize)

  const debtRatio = current.assets.isZero() ? new Decimal(0) : current.liabilities.div(current.assets).mul(100)
  const warn = settings?.health_threshold_warn ?? 50
  const danger = settings?.health_threshold_danger ?? 70

  const positive = (v: Decimal) => v.gte(0)
  /** 分叉条颜色与涨跌同一套语义（涨红跌绿，invert 时反转） */
  const barColor = (v: Decimal) => {
    const up = v.gte(0)
    const warm = invert ? !up : up
    return warm ? '#ef4444' : '#10b981'
  }
  const changeColorClass = (v: Decimal) => {
    const up = positive(v)
    if (v.isZero()) return 'text-slate-400'
    return invert
      ? (up ? 'text-green-500' : 'text-red-500')
      : (up ? 'text-red-500' : 'text-green-500')
  }

  // 当前选中月份的复盘「本月总结」
  const currentReview = reviews.find((r) => r.month === selectedMonth)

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
        <h1 className="text-2xl font-bold">{t('analytics.title')}</h1>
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
      </div>

      {/* KPI 条：净资产 / 环比 / 同比 / 本月最佳分类 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <div className="card p-4">
          <div className="text-xs text-slate-500">{t('analytics.kpi_net_worth')}</div>
          <div className="text-xl font-bold mt-1 tabular-nums">{formatMoney(current.networth, base, hide)}</div>
          <div className={`text-xs mt-1 tabular-nums ${changeColorClass(momChange)}`}>
            {hasPrev ? `${momChange.gte(0) ? '+' : ''}${formatMoney(momChange, base, hide)}` : '—'}
            <span className="text-slate-400 ml-1">{t('analytics.kpi_mom_short')}</span>
          </div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-slate-500">{t('analytics.kpi_mom')}</div>
          <div className={`text-xl font-bold mt-1 tabular-nums ${changeColorClass(momChange)}`}>
            {hasPrev && momPct ? `${momPct.gte(0) ? '+' : ''}${momPct.toFixed(1)}%` : '—'}
          </div>
          <div className="text-xs text-slate-400 mt-1 tabular-nums">
            {hasPrev ? `${momChange.gte(0) ? '+' : ''}${formatMoney(momChange, base, hide)}` : t('analytics.kpi_no_data')}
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
        <div className="card p-4">
          <div className="text-xs text-slate-500">{t('analytics.kpi_best_category')}</div>
          <div className="text-xl font-bold mt-1 truncate">
            {bestCategory ? categoryLabel(bestCategory.key) : t('analytics.kpi_best_none')}
          </div>
          <div className={`text-xs mt-1 tabular-nums ${changeColorClass(bestCategory ? bestCategory.net : new Decimal(0))}`}>
            {bestCategory ? `${bestCategory.net.gte(0) ? '+' : ''}${formatMoney(bestCategory.net, base, hide)}` : ''}
          </div>
        </div>
      </div>

      {/* 资产负债率 + 本月总结（桌面端并排） */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
      <div className="card p-4">
        <div className="text-xs text-slate-500">{t('analytics.debt_ratio')}</div>
        {/* 比率不是金额，隐私模式下保持可见 */}
        <div className="text-2xl font-bold mt-1 tabular-nums">{debtRatio.toFixed(1)}%</div>
        <div className="group relative">
          {(() => {
            const h = assessDebtHealth(debtRatio, warn, danger)
            return <div className={`text-xs mt-1 cursor-help ${h.color}`}>{h.label}</div>
          })()}
          <div className="absolute top-full left-0 mt-2 w-52 p-3 rounded-lg bg-slate-800 dark:bg-slate-700 text-white text-xs leading-relaxed opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10 shadow-lg">
            <div className="font-semibold mb-1.5">{t('health.criteria_title')}</div>
            <div>· <span className="text-green-400">{t('health.criteria_healthy')}</span>：{t('health.debt_ratio')} {'<'} {warn}%</div>
            <div>· <span className="text-yellow-400">{t('health.criteria_warning')}</span>：{warn}% ~ {danger}%</div>
            <div>· <span className="text-red-400">{t('health.criteria_danger')}</span>：{'≥'} {danger}%</div>
          </div>
        </div>
      </div>

      {/* 本月总结：当前选中月份的复盘笔记，点击可跳转复盘页查看/编辑 */}
      <div className="card p-4 flex flex-col">
        <div className="flex items-center justify-between">
          <div className="text-xs text-slate-500">{t('review.monthly_note')}</div>
          <button
            onClick={() => navigate(`/review/${selectedMonth}`)}
            className="text-xs text-brand-600 hover:text-brand-700 dark:text-brand-400 shrink-0"
          >
            {currentReview?.note ? t('analytics.summary_view') : t('analytics.summary_write')}
          </button>
        </div>
        {currentReview?.note ? (
          <p className="text-sm mt-2 leading-relaxed whitespace-pre-wrap break-words text-slate-700 dark:text-slate-200 line-clamp-6">{currentReview.note}</p>
        ) : (
          <button
            onClick={() => navigate(`/review/${selectedMonth}`)}
            className="text-sm mt-2 text-slate-400 hover:text-brand-600 dark:hover:text-brand-400 text-left transition-colors"
          >
            {t('analytics.summary_empty')}
          </button>
        )}
      </div>
      </div>

      {/* 三筛选：分类 / 账户 / 币种。四个图共同跟随，避免「这个筛了那个没筛」 */}
      <div className="flex gap-2 mb-4">
        {/* 始终保留筛选器位置：当前类型（如负债）暂无账户/数据时置灰，避免布局跳动 */}
        <FilterDropdown
          value={filterCat || '__all__'}
          onChange={(v) => { setFilterCat(v === '__all__' ? '' : v); setFilterAccount(''); setChangePage(0) }}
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

      <div className="card p-4 mb-4">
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

      <div className="card p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <h2 className="font-semibold text-sm">{t('analytics.mom_ranking')}</h2>
            <div className="flex items-center rounded-md bg-slate-100 dark:bg-slate-800 p-0.5">
              <button
                onClick={() => { setChangeTab('up'); setChangePage(0) }}
                className={`px-2 py-0.5 text-xs rounded-md transition-colors ${
                  changeTab === 'up'
                    ? 'bg-white dark:bg-slate-700 text-red-500 font-medium shadow-sm'
                    : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                }`}
              >
                {t("analytics.gainers")}
              </button>
              <button
                onClick={() => { setChangeTab('down'); setChangePage(0) }}
                className={`px-2 py-0.5 text-xs rounded-md transition-colors ${
                  changeTab === 'down'
                    ? 'bg-white dark:bg-slate-700 text-green-500 font-medium shadow-sm'
                    : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                }`}
              >
                {t("analytics.losers")}
              </button>
            </div>
          </div>
          {filteredChanges.length > 0 && (
            <div className="flex items-center gap-1 text-xs">
              <span className="text-slate-400 mr-1">{t('analytics.per_page')}</span>
              {[5, 10].map((size) => (
                <button
                  key={size}
                  onClick={() => { setChangePageSize(size); setChangePage(0) }}
                  className={`px-2 py-0.5 rounded-md transition-colors ${
                    changePageSize === size
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          )}
        </div>
        {filteredChanges.length === 0 ? (
          <div className="text-center text-slate-400 text-sm py-4">{t('analytics.no_change_data')}</div>
        ) : (
          <>
            <div className="space-y-2.5">
              {paginatedChanges.map(({ account, diff }) => (
                <Link
                  key={account.id}
                  to={`/accounts/${account.id}`}
                  className="flex items-center gap-3 -mx-2 px-2 py-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0" style={{ backgroundColor: account.color }}>
                    <Icon name={account.icon} size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm truncate">{account.name}</span>
                      <span className={`text-sm font-medium tabular-nums shrink-0 ${changeColorClass(diff)}`}>
                        {diff.gte(0) ? '+' : ''}{formatMoney(diff, base, hide)}
                      </span>
                    </div>
                    <DivergingBar
                      value={diff.toNumber()}
                      maxAbs={maxAbsDiff}
                      color={barColor(diff)}
                      className="mt-1"
                    />
                  </div>
                </Link>
              ))}
            </div>
            {totalChangePages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  onClick={() => setChangePage((p) => Math.max(0, p - 1))}
                  disabled={safeChangePage === 0}
                  className="p-1.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="text-xs text-slate-500 tabular-nums">
                  {safeChangePage + 1} / {totalChangePages}
                </span>
                <button
                  onClick={() => setChangePage((p) => Math.min(totalChangePages - 1, p + 1))}
                  disabled={safeChangePage === totalChangePages - 1}
                  className="p-1.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}

            <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-xs">
              <span className="text-slate-500">{t('analytics.total_up', { count: totals.upCount })}</span>
              <span className={`tabular-nums ${changeColorClass(totals.upSum)}`}>
                {totals.upSum.gt(0) ? '+' : ''}{formatMoney(totals.upSum, base, hide)}
              </span>
              <span className="text-slate-300">·</span>
              <span className="text-slate-500">{t('analytics.total_down', { count: totals.downCount })}</span>
              <span className={`tabular-nums ${changeColorClass(totals.downSum)}`}>
                {totals.downSum.gt(0) ? '+' : ''}{formatMoney(totals.downSum, base, hide)}
              </span>
              <span className="text-slate-300">·</span>
              <span className="text-slate-500">{t('analytics.total_net')}</span>
              <span className={`tabular-nums font-medium ${changeColorClass(totals.net)}`}>
                {totals.net.gt(0) ? '+' : ''}{formatMoney(totals.net, base, hide)}
              </span>
              {filterCat && (
                <span className="text-slate-400">· {categoryLabel(filterCat)}</span>
              )}
            </div>
          </>
        )}
      </div>

      {/* 月份选择器（与记账页一致） */}
      {showMonthPicker && (
        <MonthPicker
          month={selectedMonth}
          onSelect={setSelectedMonth}
          onClose={() => setShowMonthPicker(false)}
        />
      )}
    </div>
  )
}
