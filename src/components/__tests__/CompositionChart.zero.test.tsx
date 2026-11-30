import { describe, it, expect, vi, afterEach } from 'vitest'

// jsdom 无 matchMedia；必须在模块 import 之前注入
vi.hoisted(() => {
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
})

vi.mock('@/components/EChart', () => ({ default: () => null }))

import { render, cleanup, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { I18nProvider } from '@/lib/i18n'
import { useSettingsStore } from '@/store/settings'
import type { Account, SubAccount, Snapshot, ExchangeRate } from '@/types'
import CompositionChart from '@/components/CompositionChart'

afterEach(cleanup)

const accounts: Account[] = [
  { id: 'a1', name: '招商银行', icon: 'wallet', color: '#10b981', type: 'asset', category: 'cash', currency: 'CNY', include_in_networth: true, hidden: false, archived: false, sort_order: 0, created_at: '', updated_at: '' },
  { id: 'a2', name: '支付宝', icon: 'wallet', color: '#0ea5e9', type: 'asset', category: 'cash', currency: 'CNY', include_in_networth: true, hidden: false, archived: false, sort_order: 1, created_at: '', updated_at: '' },
]

const subAccounts: SubAccount[] = [
  { id: 's1', account_id: 'a1', name: '活期', type: 'asset', category: 'cash', currency: 'CNY', include_in_networth: true, archived: false, sort_order: 0, created_at: '', updated_at: '' },
  { id: 's2', account_id: 'a2', name: '余额宝', type: 'asset', category: 'cash', currency: 'CNY', include_in_networth: true, archived: false, sort_order: 1, created_at: '', updated_at: '' },
]

const snapshots: Snapshot[] = [
  { id: 'n1', account_id: 'a1', sub_account_id: 's1', month: '2026-09', balance: '10000', currency: 'CNY', recorded_at: '', created_at: '', updated_at: '' },
  // 本月已清零：快照存在但余额为 0
  { id: 'n2', account_id: 'a2', sub_account_id: 's2', month: '2026-09', balance: '0', currency: 'CNY', recorded_at: '', created_at: '', updated_at: '' },
]

const rates: ExchangeRate[] = []

function renderDrill() {
  useSettingsStore.setState({ settings: { base_currency: 'CNY', language: 'zh' } as any, ready: true } as any)
  render(
    <I18nProvider>
      <MemoryRouter>
      <CompositionChart
        accounts={accounts}
        subAccounts={subAccounts}
        snapshots={snapshots}
        rates={rates}
        month="2026-09"
        base="CNY"
        hide={false}
        type="asset"
        // 直接指定下钻分类，跳过点击扇区
        focusCat="cash"
      />
      </MemoryRouter>
    </I18nProvider>,
  )
}

describe('CompositionChart 下钻明细的零余额处理', () => {
  it('余额为 0 的账户不出现在明细里', () => {
    renderDrill()
    expect(screen.getByText('招商银行 · 活期')).toBeTruthy()
    expect(screen.queryByText(/余额宝/)).toBeNull()
  })

  it('用一行提示保留「有账户是 0」这个事实，不让人以为账户丢了', () => {
    renderDrill()
    expect(screen.getByText(/另有 1 个账户余额为 0/)).toBeTruthy()
  })

  it('合计只统计非零账户，页面上不出现任何 ¥0.00', () => {
    renderDrill()
    expect(screen.getAllByText(/¥10,000\.00/).length).toBeGreaterThan(0)
    expect(screen.queryByText(/¥0\.00/)).toBeNull()
  })

  it('不同主账户下的同名子账户可以被区分（前缀是强制的，不依赖撞名）', () => {
    useSettingsStore.setState({ settings: { base_currency: 'CNY', language: 'zh' } as any, ready: true } as any)
    const dupAccounts: Account[] = [
      { id: 'b1', name: '招商银行', icon: 'wallet', color: '#10b981', type: 'asset', category: 'cash', currency: 'CNY', include_in_networth: true, hidden: false, archived: false, sort_order: 0, created_at: '', updated_at: '' },
      { id: 'b2', name: '工商银行', icon: 'wallet', color: '#3b82f6', type: 'asset', category: 'cash', currency: 'CNY', include_in_networth: true, hidden: false, archived: false, sort_order: 1, created_at: '', updated_at: '' },
    ]
    const dupSubs: SubAccount[] = [
      { id: 'd1', account_id: 'b1', name: '活期', type: 'asset', category: 'cash', currency: 'CNY', include_in_networth: true, archived: false, sort_order: 0, created_at: '', updated_at: '' },
      { id: 'd2', account_id: 'b2', name: '活期', type: 'asset', category: 'cash', currency: 'CNY', include_in_networth: true, archived: false, sort_order: 0, created_at: '', updated_at: '' },
    ]
    const dupSnaps: Snapshot[] = [
      { id: 'm1', account_id: 'b1', sub_account_id: 'd1', month: '2026-09', balance: '10000', currency: 'CNY', recorded_at: '', created_at: '', updated_at: '' },
      { id: 'm2', account_id: 'b2', sub_account_id: 'd2', month: '2026-09', balance: '5000', currency: 'CNY', recorded_at: '', created_at: '', updated_at: '' },
    ]
    render(
      <I18nProvider>
        <MemoryRouter>
          <CompositionChart
            accounts={dupAccounts}
            subAccounts={dupSubs}
            snapshots={dupSnaps}
            rates={rates}
            month="2026-09"
            base="CNY"
            hide={false}
            type="asset"
            focusCat="cash"
          />
        </MemoryRouter>
      </I18nProvider>,
    )
    // 两行都叫「活期」时无法区分是谁的，撞名后各自补上主账户
    expect(screen.getByText('招商银行 · 活期')).toBeTruthy()
    expect(screen.getByText('工商银行 · 活期')).toBeTruthy()
    expect(screen.queryByText('活期')).toBeNull()
  })

  it('即使唯一、即使不撞名，也强制带主账户前缀', () => {
    renderDrill()
    // 现金分类下只有一个非零子账户「活期」，名字仍然带主账户
    expect(screen.getByText('招商银行 · 活期')).toBeTruthy()
    expect(screen.queryByText('活期')).toBeNull()
  })

  it('子账户没起名时退回分类名，同样带主账户前缀', () => {
    useSettingsStore.setState({ settings: { base_currency: 'CNY', language: 'zh' } as any, ready: true } as any)
    const unnamedSubs: SubAccount[] = [
      { id: 's1', account_id: 'a1', name: '', type: 'asset', category: 'cash', currency: 'CNY', include_in_networth: true, archived: false, sort_order: 0, created_at: '', updated_at: '' },
    ]
    render(
      <I18nProvider>
        <MemoryRouter>
          <CompositionChart
            accounts={accounts}
            subAccounts={unnamedSubs}
            snapshots={snapshots}
            rates={rates}
            month="2026-09"
            base="CNY"
            hide={false}
            type="asset"
            focusCat="cash"
          />
        </MemoryRouter>
      </I18nProvider>,
    )
    expect(screen.getByText('招商银行 · 现金/活期')).toBeTruthy()
  })

  it('没有 0 余额账户时不显示提示行', () => {
    useSettingsStore.setState({ settings: { base_currency: 'CNY', language: 'zh' } as any, ready: true } as any)
    render(
      <I18nProvider>
        <MemoryRouter>
        <CompositionChart
          accounts={accounts}
          subAccounts={subAccounts}
          snapshots={snapshots.filter((s) => s.id !== 'n2')}
          rates={rates}
          month="2026-09"
          base="CNY"
          hide={false}
          type="asset"
          focusCat="cash"
        />
        </MemoryRouter>
      </I18nProvider>,
    )
    expect(screen.queryByText(/余额为 0/)).toBeNull()
  })
})
