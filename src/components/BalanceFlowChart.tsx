import { useMemo, useState } from 'react'
import Decimal from 'decimal.js'
import { ChevronDown } from 'lucide-react'
import type { Account, SubAccount, Snapshot, ExchangeRate } from '@/types'
import { categoryLabel, subAccountIcon, subAccountColor, isNoColor } from '@/types'
import { buildSnapshotMap, rateFor, formatMoney } from '@/lib/money'
import { chartColorAt } from '@/lib/palette'
import { Icon } from '@/components/Icon'
import { useTranslation } from '@/lib/i18n'

interface Props {
  accounts: Account[]
  subAccounts?: SubAccount[]
  snapshots: Snapshot[]
  rates: ExchangeRate[]
  month: string
  base: string
  hide?: boolean
  /** 资产 / 负债视图；只渲染该类型，与构成图、趋势图的 tab 保持一致 */
  type?: 'asset' | 'liability'
  focusCat?: string | null
  focusAccount?: string | null
}

type Leaf = {
  id: string
  name: string
  icon: string
  color: string
  value: Decimal
}

type Group = {
  key: string
  name: string
  color: string
  total: Decimal
  leaves: Leaf[]
}

/**
 * 构成明细：按分类分组的横向分层条形图（存量构成，不是资金流水）。
 *
 * 为什么不是桑基图：桑基的节点高度严格按流量比例分配，遇到「房产占 84%、其余 7 个账户
 * 共 16%」这类分布时，小节点会被压到 1～2px，标签必然叠死，靠调画布高度或节点间距
 * 都救不回来（要让每个小账户占 20px，画布需要 1000px 以上）。这里改成固定行高的条形，
 * 行高与金额无关，所以标签永远可读，账户多了只是页面变长。
 */
export default function BalanceFlowChart({
  accounts,
  subAccounts = [],
  snapshots,
  rates,
  month,
  base,
  hide,
  type = 'asset',
  focusCat,
  focusAccount,
}: Props) {
  const { t } = useTranslation()
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())

  const { groups, total, zeroCount } = useMemo(() => {
    const snapMap = buildSnapshotMap(snapshots)
    const hasSubs = subAccounts.length > 0
    const units = hasSubs ? subAccounts : accounts
    const accountMap = new Map<string, Account>()
    for (const a of accounts) accountMap.set(a.id, a)

    // 双筛选：分类焦点只留该分类；账户焦点下钻到其所属分类并只留该账户（与原桑基一致）
    const focusAccountId = focusAccount || null
    const focusCategory =
      focusCat || (focusAccount ? accountMap.get(focusAccount)?.category ?? null : null)

    const byCat = new Map<string, Leaf[]>()
    /** 先收集、后命名：是否需要补后缀要看「全局是否重名」，见下方第二遍 */
    const items: { u: Account | SubAccount; acc: Account; own: string; rawName: string; value: Decimal }[] = []
    let sum = new Decimal(0)
    // 余额恰好为 0 的账户不占一行（对「构成」没有贡献），但会在底部说明省略了几个，
    // 否则用户会以为账户丢了。注意「本月没记账」在上一段就已经 continue 掉了，不会被算进这里。
    const zeroAccounts = new Set<string>()

    for (const u of units) {
      if (u.type !== type || u.archived || !u.include_in_networth) continue
      const accId = hasSubs ? (u as SubAccount).account_id : u.id
      const acc = accountMap.get(accId)
      if (!acc || acc.archived) continue
      if (focusCategory && u.category !== focusCategory) continue
      if (focusAccountId && accId !== focusAccountId) continue

      const subId = hasSubs ? (u as SubAccount).id : undefined
      const snapKey = subId ? `${accId}|${month}|${subId}` : `${u.id}|${month}`
      const snap = subId
        ? snapMap.get(snapKey)
        : snapMap.get(snapKey) ?? snapMap.get(`${accId}|${month}`)
      if (!snap) continue
      // 缺汇率直接跳过，不能按 1:1 折算（与构成图 / 汇总函数口径一致）
      const rate = rateFor(rates, snap.currency ?? u.currency, month, base)
      if (!rate) continue

      const value = new Decimal(snap.balance).mul(rate).abs()
      if (value.isZero()) { zeroAccounts.add(accId); continue }

      // 先只算「裸名」：子账户有名字就用名字，没名字退回主账户名（分类名在组标题里，不重复）。
      // 要不要补后缀必须等所有行都收齐再统一判断 —— 边生成边去重只会给后出现的那条加后缀，
      // 同一个账户的两个未命名子账户就会一条带后缀、一条不带。
      const own = hasSubs ? ((u as SubAccount).name ?? '').trim() : ''
      const rawName = hasSubs ? (own || acc.name) : (u as Account).name
      items.push({ u, acc, own, rawName, value })
      sum = sum.add(value)
    }

    // 第二遍：裸名重名（同账户多个未命名子账户）或恰好等于分类名时，统一补「主账户 · 子账户/分类」，
    // 保证每个账户下的各条要么全带后缀、要么全不带，不会出现一条一个样。
    const nameCount = new Map<string, number>()
    for (const it of items) nameCount.set(it.rawName, (nameCount.get(it.rawName) ?? 0) + 1)
    for (const it of items) {
      const needSuffix = (nameCount.get(it.rawName) ?? 0) > 1 || it.rawName === categoryLabel(it.u.category)
      const suffix = it.own || categoryLabel(it.u.category)
      // 主账户名恰好等于后缀（如「房贷」）时再加前缀只会得到「房贷 · 房贷」
      const name = needSuffix && it.acc.name !== suffix ? `${it.acc.name} · ${suffix}` : it.rawName
      const leaf: Leaf = {
        id: it.u.id,
        name,
        icon: hasSubs ? subAccountIcon(it.u as SubAccount, it.acc.icon) : (it.u as Account).icon,
        // 叶子徽标底色保留「无色」原值；resolveChartColor 会把 transparent 变成蓝色
        color: hasSubs ? subAccountColor(it.u as SubAccount, it.acc.color) : (it.u as Account).color,
        value: it.value,
      }
      const list = byCat.get(it.u.category)
      if (list) list.push(leaf)
      else byCat.set(it.u.category, [leaf])
    }

    const out: Group[] = [...byCat.entries()].map(([key, leaves]) => {
      leaves.sort((a, b) => b.value.minus(a.value).toNumber())
      const groupTotal = leaves.reduce((s, l) => s.add(l.value), new Decimal(0))
      return { key, name: categoryLabel(key), color: '', total: groupTotal, leaves }
    })
    out.sort((a, b) => b.total.minus(a.total).toNumber())
    // 颜色与饼图 / 堆叠条同一套（palette），按金额降序分配，保证同一分类在不同图里同色
    out.forEach((g, i) => { g.color = chartColorAt(i) })

    return { groups: out, total: sum, zeroCount: zeroAccounts.size }
  }, [accounts, subAccounts, snapshots, rates, month, base, type, focusCat, focusAccount])

  if (groups.length === 0) {
    return <div className="py-8 text-center text-sm text-slate-400">{t('common.no_data')}</div>
  }

  const totalNum = total.toNumber()
  const pct = (v: Decimal) => (totalNum > 0 ? v.div(total).mul(100).toNumber() : 0)

  const toggle = (key: string) => {
    setCollapsed((cur) => {
      const next = new Set(cur)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  return (
    <div className="space-y-1">
      {groups.map((g) => {
        const open = !collapsed.has(g.key)
        const gPct = pct(g.total)
        return (
          <div key={g.key}>
            <button
              type="button"
              onClick={() => toggle(g.key)}
              aria-expanded={open}
              className="w-full flex items-center gap-2 h-7 rounded-lg px-1 -mx-1 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors text-left"
            >
              {/* 左侧标签列宽度在分类行 / 子行之间保持一致，条形起点才能对齐比较 */}
              <span className="w-28 lg:w-44 shrink-0 flex items-center gap-2 min-w-0">
                <ChevronDown
                  size={12}
                  className={`shrink-0 text-slate-400 transition-transform ${open ? '' : '-rotate-90'}`}
                />
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: g.color }} />
                <span className="truncate text-xs font-medium text-slate-700 dark:text-slate-200">
                  {g.name}
                </span>
              </span>
              <div className="flex-1 min-w-0 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${Math.max(gPct, 0.6)}%`, backgroundColor: g.color }}
                />
              </div>
              <span className="shrink-0 text-right tabular-nums text-xs text-slate-600 dark:text-slate-300 w-[5.5rem] lg:w-24">
                {formatMoney(g.total, base, hide)}
              </span>
              <span className="shrink-0 text-right tabular-nums text-[11px] text-slate-400 w-10">
                {gPct.toFixed(1)}%
              </span>
            </button>

            {open && (
              <div className="mt-0.5 space-y-0.5">
                {g.leaves.map((l) => {
                  const lPct = pct(l.value)
                  return (
                    <div key={l.id} className="flex items-center gap-2 min-h-6 py-0.5 pr-1">
                      <span className="w-28 lg:w-44 shrink-0 flex items-center gap-2 pl-4 lg:pl-6 min-w-0">
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${isNoColor(l.color) ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300' : 'text-white'}`}
                          style={isNoColor(l.color) ? undefined : { backgroundColor: l.color }}
                        >
                          <Icon name={l.icon} size={10} />
                        </span>
                        <span className="text-[11px] leading-tight text-slate-500 dark:text-slate-400 line-clamp-2">
                          {l.name}
                        </span>
                      </span>
                      <div className="flex-1 min-w-0 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        {/* 条形沿用分类色：同一分类下的账户是同色系，靠长度区分，避免多套配色打架 */}
                        <div
                          className="h-full rounded-full opacity-75"
                          style={{ width: `${Math.max(lPct, 0.6)}%`, backgroundColor: g.color }}
                        />
                      </div>
                      <span className="shrink-0 text-right tabular-nums text-[11px] text-slate-500 dark:text-slate-400 w-[5.5rem] lg:w-24">
                        {formatMoney(l.value, base, hide)}
                      </span>
                      <span className="shrink-0 text-right tabular-nums text-[10px] text-slate-400 w-10">
                        {lPct.toFixed(1)}%
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )
      })}

      {zeroCount > 0 && (
        <div className="flex items-center h-6 pl-6">
          <span className="text-[10px] text-slate-400">{t('composition.zero_omitted', { count: zeroCount })}</span>
        </div>
      )}

      <div className="flex items-center gap-2 pt-2 mt-1 border-t border-slate-100 dark:border-slate-800">
        <span className="w-28 lg:w-44 shrink-0 text-[11px] text-slate-400">{t('flow.total')}</span>
        <div className="flex-1" />
        <span className="shrink-0 text-right tabular-nums text-xs font-medium w-[5.5rem] lg:w-24">
          {formatMoney(total, base, hide)}
        </span>
        <span className="shrink-0 w-10" />
      </div>
    </div>
  )
}
