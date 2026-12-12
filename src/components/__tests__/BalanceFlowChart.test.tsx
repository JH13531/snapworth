import { describe, it, expect, beforeEach, vi } from 'vitest'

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

import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { I18nProvider } from '@/lib/i18n'
import { useSettingsStore } from '@/store/settings'
import type { Account, SubAccount, Snapshot, ExchangeRate } from '@/types'

import BalanceFlowChart from '@/components/BalanceFlowChart'

const accounts: Account[] = [
  { id: 'a1', name: '富途证券', icon: 'trending-up', color: '#3b82f6', type: 'asset', category: 'investment', currency: 'CNY', include_in_networth: true, hidden: false, archived: false, sort_order: 0, created_at: '', updated_at: '' },
  { id: 'a2', name: '招商银行', icon: 'wallet', color: '#10b981', type: 'asset', category: 'cash', currency: 'CNY', include_in_networth: true, hidden: false, archived: false, sort_order: 1, created_at: '', updated_at: '' },
]

const subAccounts: SubAccount[] = [
  { id: 's1', account_id: 'a1', name: '投资现金', icon: 'wallet', color: '#3b82f6', type: 'asset', category: 'investment', currency: 'CNY', include_in_networth: true, archived: false, sort_order: 0, created_at: '', updated_at: '' },
  { id: 's2', account_id: 'a1', name: '股票', icon: 'trending-up', color: '#3b82f6', type: 'asset', category: 'investment', currency: 'CNY', include_in_networth: true, archived: false, sort_order: 1, created_at: '', updated_at: '' },
  { id: 's3', account_id: 'a2', name: '活期', icon: 'wallet', color: '#10b981', type: 'asset', category: 'cash', currency: 'CNY', include_in_networth: true, archived: false, sort_order: 0, created_at: '', updated_at: '' },
]

const snapshots: Snapshot[] = [
  { id: 'n1', account_id: 'a1', sub_account_id: 's1', month: '2026-09', balance: '100', currency: 'CNY', recorded_at: '', created_at: '', updated_at: '' },
  { id: 'n2', account_id: 'a1', sub_account_id: 's2', month: '2026-09', balance: '200', currency: 'CNY', recorded_at: '', created_at: '', updated_at: '' },
  { id: 'n3', account_id: 'a2', sub_account_id: 's3', month: '2026-09', balance: '300', currency: 'CNY', recorded_at: '', created_at: '', updated_at: '' },
]

const rates: ExchangeRate[] = []

function renderFlow(props: Record<string, unknown> = {}) {
  return render(
    <I18nProvider>
      <BalanceFlowChart
        accounts={accounts}
        subAccounts={subAccounts}
        snapshots={snapshots}
        rates={rates}
        month="2026-09"
        base="CNY"
        {...props}
      />
    </I18nProvider>,
  )
}

beforeEach(() => {
  cleanup()
  useSettingsStore.setState({ settings: { base_currency: 'CNY', language: 'zh' } as any, ready: true } as any)
})

describe('BalanceFlowChart 构成明细（横向分层条形）', () => {
  it('无筛选时列出全部分类及其账户', () => {
    renderFlow()
    expect(screen.getByText('投资(基金/股票)')).toBeTruthy()
    expect(screen.getByText('现金/活期')).toBeTruthy()
    expect(screen.getByText('投资现金')).toBeTruthy()
    expect(screen.getByText('股票')).toBeTruthy()
    expect(screen.getByText('活期')).toBeTruthy()
  })

  it('focusAccount 时只显示该账户', () => {
    renderFlow({ focusAccount: 'a2' })
    expect(screen.getByText('活期')).toBeTruthy()
    expect(screen.queryByText('投资现金')).toBeNull()
    expect(screen.queryByText('股票')).toBeNull()
    expect(screen.queryByText('投资(基金/股票)')).toBeNull()
  })

  it('focusCat 时只显示该分类下的账户', () => {
    renderFlow({ focusCat: 'cash' })
    expect(screen.getByText('活期')).toBeTruthy()
    expect(screen.queryByText('投资现金')).toBeNull()
    expect(screen.queryByText('投资(基金/股票)')).toBeNull()
  })

  it('子账户名与分类名冲突时，去重为「主账户 · 子账户」顺序', () => {
    const dupAccounts: Account[] = [
      { id: 'a1', name: '富途证券', icon: 'wallet', color: '#3b82f6', type: 'asset', category: 'cash', currency: 'CNY', include_in_networth: true, hidden: false, archived: false, sort_order: 0, created_at: '', updated_at: '' },
    ]
    const dupSubs: SubAccount[] = [
      { id: 's1', account_id: 'a1', name: '现金/活期', icon: 'wallet', color: '#3b82f6', type: 'asset', category: 'cash', currency: 'CNY', include_in_networth: true, archived: false, sort_order: 0, created_at: '', updated_at: '' },
    ]
    const dupSnaps: Snapshot[] = [
      { id: 'n1', account_id: 'a1', sub_account_id: 's1', month: '2026-09', balance: '100', currency: 'CNY', recorded_at: '', created_at: '', updated_at: '' },
    ]
    renderFlow({ accounts: dupAccounts, subAccounts: dupSubs, snapshots: dupSnaps })
    // 分类节点叫「现金/活期」，账户节点同名 → 账户补主账户前缀，避免同一层两个同名标签
    expect(screen.getByText('富途证券 · 现金/活期')).toBeTruthy()
    expect(screen.queryByText('现金/活期 · 富途证券')).toBeNull()
  })

  it('自定义分类的账户也出现（不消失）', () => {
    const customAccounts: Account[] = [
      { id: 'a1', name: '养老金账户', icon: 'wallet', color: '#3b82f6', type: 'asset', category: '养老金', currency: 'CNY', include_in_networth: true, hidden: false, archived: false, sort_order: 0, created_at: '', updated_at: '' },
    ]
    const customSubs: SubAccount[] = [
      { id: 's1', account_id: 'a1', name: '个人养老金', icon: 'wallet', color: '#3b82f6', type: 'asset', category: '养老金', currency: 'CNY', include_in_networth: true, archived: false, sort_order: 0, created_at: '', updated_at: '' },
    ]
    const customSnaps: Snapshot[] = [
      { id: 'n1', account_id: 'a1', sub_account_id: 's1', month: '2026-09', balance: '100', currency: 'CNY', recorded_at: '', created_at: '', updated_at: '' },
    ]
    renderFlow({ accounts: customAccounts, subAccounts: customSubs, snapshots: customSnaps })
    expect(screen.getByText('养老金')).toBeTruthy()
    expect(screen.getByText('个人养老金')).toBeTruthy()
  })

  it('余额为 0 的账户不占一行，但在底部说明省略了几个', () => {
    const zeroSub: SubAccount = {
      id: 's4', account_id: 'a2', name: '冻结账户', icon: 'wallet', color: '#10b981',
      type: 'asset', category: 'cash', currency: 'CNY', include_in_networth: true,
      archived: false, sort_order: 2, created_at: '', updated_at: '',
    }
    const zeroSnap: Snapshot = {
      id: 'n4', account_id: 'a2', sub_account_id: 's4', month: '2026-09',
      balance: '0', currency: 'CNY', recorded_at: '', created_at: '', updated_at: '',
    }
    renderFlow({
      subAccounts: [...subAccounts, zeroSub],
      snapshots: [...snapshots, zeroSnap],
    })
    // 0 值对「构成」没有贡献，不占行，避免稀释信息密度
    expect(screen.queryByText('冻结账户')).toBeNull()
    // 但必须告知被省略，否则用户会以为账户丢了
    expect(screen.getByText(/另有 1 个账户余额为 0/)).toBeTruthy()
  })

  it('同一账户的多个未命名子账户：每一条都补后缀，不会只有后出现的那条带后缀', () => {
    // 子账户都没起名 → 都退回主账户名「国泰君安」。若不统一补后缀，
    // 去重只会命中后出现的那条，出现「一条带后缀、一条裸名」的割裂。
    const oneAccount: Account[] = [
      { id: 'a1', name: '国泰君安', icon: 'trending-up', color: '#3b82f6', type: 'asset', category: 'investment', currency: 'CNY', include_in_networth: true, hidden: false, archived: false, sort_order: 0, created_at: '', updated_at: '' },
    ]
    const twoUnnamedSubs: SubAccount[] = [
      { id: 's1', account_id: 'a1', name: '', icon: 'trending-up', color: '#3b82f6', type: 'asset', category: 'investment', currency: 'CNY', include_in_networth: true, archived: false, sort_order: 0, created_at: '', updated_at: '' },
      { id: 's2', account_id: 'a1', name: '', icon: 'wallet', color: '#3b82f6', type: 'asset', category: 'cash', currency: 'CNY', include_in_networth: true, archived: false, sort_order: 1, created_at: '', updated_at: '' },
    ]
    const twoSnaps: Snapshot[] = [
      { id: 'n1', account_id: 'a1', sub_account_id: 's1', month: '2026-09', balance: '100', currency: 'CNY', recorded_at: '', created_at: '', updated_at: '' },
      { id: 'n2', account_id: 'a1', sub_account_id: 's2', month: '2026-09', balance: '200', currency: 'CNY', recorded_at: '', created_at: '', updated_at: '' },
    ]
    renderFlow({ accounts: oneAccount, subAccounts: twoUnnamedSubs, snapshots: twoSnaps })
    expect(screen.getByText('国泰君安 · 投资(基金/股票)')).toBeTruthy()
    expect(screen.getByText('国泰君安 · 现金/活期')).toBeTruthy()
    // 不应再出现裸名的那一行
    expect(screen.queryByText('国泰君安')).toBeNull()
  })

  it('无数据时给出空状态，不渲染空条', () => {
    renderFlow({ snapshots: [] })
    expect(screen.getByText('暂无数据')).toBeTruthy()
  })

  it('点击分类行可折叠 / 展开该分类下的账户', () => {
    renderFlow()
    const header = screen.getByRole('button', { name: /现金\/活期/ })
    expect(header.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByText('活期')).toBeTruthy()

    fireEvent.click(header)
    expect(header.getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByText('活期')).toBeNull()

    fireEvent.click(header)
    expect(screen.getByText('活期')).toBeTruthy()
  })
})
