import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, waitFor, cleanup, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { I18nProvider } from '@/lib/i18n'
import { db } from '@/db'
import AnalyticsPage from '@/pages/AnalyticsPage'
import { useSettingsStore } from '@/store/settings'

vi.mock('@/components/CompositionChart', () => ({ default: () => null }))
vi.mock('@/components/CategoryTrendChart', () => ({ default: () => null }))
vi.mock('@/components/BalanceFlowChart', () => ({ default: () => null }))
vi.mock('@/components/NetChangeBarChart', () => ({ default: () => null }))
vi.mock('@/hooks/useSwipeGesture', () => ({ useSwipeGesture: () => {} }))

// 这些用例的数据固定在 2026-08/09，把「当前月」一并钉死。
// 否则真实时钟前进后，页面默认月份会跑出数据范围，测试随时间腐烂。
vi.mock('@/lib/date', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/date')>()
  return { ...actual, currentMonth: () => '2026-09' }
})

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

afterEach(cleanup)

beforeEach(async () => {
  useSettingsStore.setState({ settings: { base_currency: 'CNY' } as any, ready: true } as any)
  await db.snapshots.clear()
  await db.accounts.clear()
  await db.subAccounts.clear()
  await db.monthlyReviews.clear()
  await db.accounts.add({
    id: 'a1', name: '招商银行', icon: 'wallet', color: '#000',
    type: 'asset', category: 'cash', currency: 'CNY',
    include_in_networth: true, hidden: false, archived: false, sort_order: 0,
    created_at: '', updated_at: '',
  } as any)
  await db.subAccounts.bulkAdd([
    { id: 's1', account_id: 'a1', name: '活期', type: 'asset', category: 'cash', currency: 'CNY', include_in_networth: true, archived: false, sort_order: 0, created_at: '', updated_at: '' },
    // 9 月新建的子账户
    { id: 's2', account_id: 'a1', name: '理财', type: 'asset', category: 'investment', currency: 'CNY', include_in_networth: true, archived: false, sort_order: 1, created_at: '', updated_at: '' },
  ] as any)
  // 8 月：只有活期 1000；9 月：活期 1200 + 理财 500 → 账户真实环比 +700
  // 注意 id 顺序：n3（理财 500）最后，旧逻辑按主账户取数会把它当成整个账户的 9 月余额 → 误判 -500
  await db.snapshots.bulkAdd([
    { id: 'n1', account_id: 'a1', sub_account_id: 's1', month: '2026-08', balance: '1000', currency: 'CNY', created_at: '', updated_at: '' },
    { id: 'n2', account_id: 'a1', sub_account_id: 's1', month: '2026-09', balance: '1200', currency: 'CNY', created_at: '', updated_at: '' },
    { id: 'n3', account_id: 'a1', sub_account_id: 's2', month: '2026-09', balance: '500', currency: 'CNY', created_at: '', updated_at: '' },
  ] as any)
})

describe('AnalyticsPage 精简与口径统一', () => {
  it('展示本月最佳分类（含新建子账户）与当月复盘直达入口，不再重复渲染环比变动排行与资产负债率', async () => {
    render(
      <I18nProvider>
        <MemoryRouter>
          <AnalyticsPage />
        </MemoryRouter>
      </I18nProvider>,
    )
    // 投资(基金/股票) 新增 +500，现金/活期 +200 -> 最佳分类为 投资(基金/股票) (+¥500.00)
    await waitFor(() => expect(screen.getByText('投资(基金/股票)')).toBeTruthy())
    expect(screen.getByText('+¥500.00')).toBeTruthy()
    const reviewLink = screen.getByRole('link', { name: /当月复盘/ })
    expect(reviewLink.getAttribute('href')).toBe('/review/2026-09')
    expect(screen.queryByText('环比变动排行')).toBeNull()
    expect(screen.queryByText('资产负债率')).toBeNull()
  })

  it('断档月时，本月最佳分类自动以最近有数据的月份（nearestPriorMonth）为基准', async () => {
    await db.snapshots.clear()
    await db.snapshots.bulkAdd([
      { id: 'n1', account_id: 'a1', sub_account_id: 's1', month: '2026-07', balance: '1000', currency: 'CNY', created_at: '', updated_at: '' },
      { id: 'n2', account_id: 'a1', sub_account_id: 's1', month: '2026-09', balance: '1500', currency: 'CNY', created_at: '', updated_at: '' },
    ] as any)

    render(
      <I18nProvider>
        <MemoryRouter>
          <AnalyticsPage />
        </MemoryRouter>
      </I18nProvider>,
    )

    await waitFor(() => expect(screen.getByText('现金/活期')).toBeTruthy())
    expect(screen.getByText('+¥500.00')).toBeTruthy()
    expect(screen.getAllByText(/较 07月/).length).toBeGreaterThan(0)
  })

  it('支持在「结构与趋势」与「两月对比」二级 Tab 间切换', async () => {
    render(
      <I18nProvider>
        <MemoryRouter>
          <AnalyticsPage />
        </MemoryRouter>
      </I18nProvider>,
    )
    const compareTab = await waitFor(() => screen.getByRole('button', { name: '两月对比' }))
    fireEvent.click(compareTab)
    await waitFor(() => expect(screen.getByText('选择任意两个月份，查看净资产的变化')).toBeTruthy())

    const structureTab = screen.getByRole('button', { name: '结构与趋势' })
    fireEvent.click(structureTab)
    await waitFor(() => expect(screen.getByText('本月最佳分类')).toBeTruthy())
  })
})
