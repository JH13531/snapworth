import { describe, it, expect, vi } from 'vitest'

// jsdom 无 matchMedia；必须在模块 import 之前注入
const { captured } = vi.hoisted(() => {
  if (!window.matchMedia) {
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    })) as any
  }
  return { captured: [] as Record<string, any>[] }
})

vi.mock('@/components/EChart', () => ({
  default: ({ option }: { option: Record<string, any> }) => {
    captured.push(option)
    return null
  },
}))

import { render, cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import { I18nProvider } from '@/lib/i18n'
import type { Account, SubAccount, Snapshot, ExchangeRate } from '@/types'
import CompositionChart from '@/components/CompositionChart'

afterEach(cleanup)

const accounts: Account[] = [
  { id: 'a1', name: '招商银行', icon: 'wallet', color: '#10b981', type: 'asset', category: 'cash', currency: 'CNY', include_in_networth: true, hidden: false, archived: false, sort_order: 0, created_at: '', updated_at: '' },
  { id: 'a2', name: '美股券商', icon: 'trending-up', color: '#3b82f6', type: 'asset', category: 'investment', currency: 'USD', include_in_networth: true, hidden: false, archived: false, sort_order: 1, created_at: '', updated_at: '' },
  { id: 'a3', name: '港股账户', icon: 'trending-up', color: '#f59e0b', type: 'asset', category: 'investment', currency: 'HKD', include_in_networth: true, hidden: false, archived: false, sort_order: 2, created_at: '', updated_at: '' },
]

const subAccounts: SubAccount[] = [
  { id: 's1', account_id: 'a1', name: '活期', type: 'asset', category: 'cash', currency: 'CNY', include_in_networth: true, archived: false, sort_order: 0, created_at: '', updated_at: '' },
  { id: 's2', account_id: 'a2', name: '美股', type: 'asset', category: 'investment', currency: 'USD', include_in_networth: true, archived: false, sort_order: 0, created_at: '', updated_at: '' },
  { id: 's3', account_id: 'a3', name: '港股', type: 'asset', category: 'investment', currency: 'HKD', include_in_networth: true, archived: false, sort_order: 0, created_at: '', updated_at: '' },
]

const snapshots: Snapshot[] = [
  { id: 'n1', account_id: 'a1', sub_account_id: 's1', month: '2026-09', balance: '10000', currency: 'CNY', recorded_at: '', created_at: '', updated_at: '' },
  { id: 'n2', account_id: 'a2', sub_account_id: 's2', month: '2026-09', balance: '1000', currency: 'USD', recorded_at: '', created_at: '', updated_at: '' },
  { id: 'n3', account_id: 'a3', sub_account_id: 's3', month: '2026-09', balance: '5000', currency: 'HKD', recorded_at: '', created_at: '', updated_at: '' },
]

const rates: ExchangeRate[] = [
  { month: '2026-09', currency: 'USD', rate_to_base: '7.15', created_at: '', updated_at: '' },
  { month: '2026-09', currency: 'HKD', rate_to_base: '0.91', created_at: '', updated_at: '' },
]

function renderChart(groupBy: 'category' | 'currency') {
  captured.length = 0
  render(
    <I18nProvider>
      <CompositionChart
        accounts={accounts}
        subAccounts={subAccounts}
        snapshots={snapshots}
        rates={rates}
        month="2026-09"
        base="CNY"
        hide={false}
        type="asset"
        groupBy={groupBy}
      />
    </I18nProvider>,
  )
  const data: { name: string; key: string; value: number; original?: number }[] = captured[0]?.series?.[0]?.data ?? []
  return data
}

const sum = (d: { value: number }[]) => d.reduce((s, x) => s + x.value, 0)

describe('CompositionChart 分组维度', () => {
  it('默认按分类：两个投资账户合并在「投资」下', () => {
    const data = renderChart('category')
    expect(data.map((d) => d.key).sort()).toEqual(['cash', 'investment'])
    // 美股 1000×7.15 + 港股 5000×0.91 = 7150 + 4550 = 11700
    expect(data.find((d) => d.key === 'investment')!.value).toBe(11700)
  })

  it('按币种：三个币种各自成块，名称带币种代码', () => {
    const data = renderChart('currency')
    expect(data.map((d) => d.key).sort()).toEqual(['CNY', 'HKD', 'USD'])
    // 名称形如「美元 USD」，不依赖当前语言
    expect(data.every((d) => d.name.includes(d.key))).toBe(true)
    expect(data.find((d) => d.key === 'USD')!.value).toBe(7150)
    expect(data.find((d) => d.key === 'HKD')!.value).toBe(4550)
  })

  it('按币种时每个扇区带原币金额（tooltip 展示原币与汇率用）', () => {
    const data = renderChart('currency')
    expect(data.find((d) => d.key === 'USD')!.original).toBe(1000)
    expect(data.find((d) => d.key === 'HKD')!.original).toBe(5000)
    expect(data.find((d) => d.key === 'CNY')!.original).toBe(10000)
  })

  it('按分类时不带原币 —— 不同币种的原币相加没有意义', () => {
    const data = renderChart('category')
    expect(data.every((d) => d.original === undefined)).toBe(true)
  })

  it('两种分组的合计相等（折算口径一致，可核对）', () => {
    const byCat = renderChart('category')
    const byCur = renderChart('currency')
    expect(sum(byCat)).toBe(21700)
    expect(sum(byCur)).toBe(sum(byCat))
  })

  it('缺汇率的持仓被跳过而不是按 1:1 计入', () => {
    captured.length = 0
    render(
      <I18nProvider>
        <CompositionChart
          accounts={accounts}
          subAccounts={subAccounts}
          snapshots={snapshots}
          rates={[] as ExchangeRate[]}
          month="2026-09"
          base="CNY"
          hide={false}
          type="asset"
          groupBy="currency"
        />
      </I18nProvider>,
    )
    const data: { key: string; value: number }[] = captured[0]?.series?.[0]?.data ?? []
    expect(data.map((d) => d.key)).toEqual(['CNY'])
    expect(sum(data)).toBe(10000)
  })
})
