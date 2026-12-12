import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, waitFor, cleanup, fireEvent } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { I18nProvider } from '@/lib/i18n'
import { db } from '@/db'
import ReviewPage from '@/pages/ReviewPage'
import { useSettingsStore } from '@/store/settings'

vi.mock('@/hooks/useSwipeGesture', () => ({ useSwipeGesture: () => {} }))
vi.mock('@/components/Toast', () => ({ useToast: () => ({ toast: vi.fn() }) }))
vi.mock('@/lib/backup-file', () => ({ writeFileAutoBackup: vi.fn() }))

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
})

describe('ReviewPage 一级导航与月份切换', () => {
  it('无 :month 参数访问 /review 时，默认展示最新有数据的月份', async () => {
    await db.accounts.add({
      id: 'a1', name: '招商银行', icon: 'wallet', color: '#000',
      type: 'asset', category: 'cash', currency: 'CNY',
      include_in_networth: true, hidden: false, archived: false, sort_order: 0,
      created_at: '', updated_at: '',
    } as any)
    await db.subAccounts.add({
      id: 's1', account_id: 'a1', name: '活期', type: 'asset', category: 'cash',
      currency: 'CNY', include_in_networth: true, archived: false, sort_order: 0,
      created_at: '', updated_at: '',
    } as any)
    await db.snapshots.bulkAdd([
      { id: 'n1', account_id: 'a1', sub_account_id: 's1', month: '2026-08', balance: '1000', currency: 'CNY', created_at: '', updated_at: '' },
      { id: 'n2', account_id: 'a1', sub_account_id: 's1', month: '2026-09', balance: '1500', currency: 'CNY', created_at: '', updated_at: '' },
    ] as any)

    render(
      <I18nProvider>
        <MemoryRouter initialEntries={['/review']}>
          <Routes>
            <Route path="/review" element={<ReviewPage />} />
            <Route path="/review/:month" element={<ReviewPage />} />
          </Routes>
        </MemoryRouter>
      </I18nProvider>,
    )

    await waitFor(() => expect(screen.getByRole('button', { name: /2026年9月/ })).toBeTruthy())
    expect(screen.getAllByText('¥1,500.00').length).toBeGreaterThanOrEqual(1)
  })

  it('无任何快照数据时显示空态引导', async () => {
    render(
      <I18nProvider>
        <MemoryRouter initialEntries={['/review']}>
          <Routes>
            <Route path="/review" element={<ReviewPage />} />
          </Routes>
        </MemoryRouter>
      </I18nProvider>,
    )

    await waitFor(() => expect(screen.getByText('还没有可复盘的数据，先去记一笔吧')).toBeTruthy())
  })

  it('切换到年度复盘：跨年基准计算全年增幅、最佳/最大回撤月份、标签频次筛选及跳转回月度复盘', async () => {
    await db.accounts.add({
      id: 'a1', name: '招商银行', icon: 'wallet', color: '#000',
      type: 'asset', category: 'cash', currency: 'CNY',
      include_in_networth: true, hidden: false, archived: false, sort_order: 0,
      created_at: '', updated_at: '',
    } as any)
    await db.subAccounts.add({
      id: 's1', account_id: 'a1', name: '活期', type: 'asset', category: 'cash',
      currency: 'CNY', include_in_networth: true, archived: false, sort_order: 0,
      created_at: '', updated_at: '',
    } as any)
    // 2025-12: 1000 -> 2026-01: 1500 (+500) -> 2026-02: 1300 (-200) -> 2026-03: 1800 (+500)
    // 全年对比 2025-12 -> 2026-03：净增 +800 (+80.0%)，最佳月份 01月/03月 (+500)，最大回撤 02月 (-200)
    await db.snapshots.bulkAdd([
      { id: 'n0', account_id: 'a1', sub_account_id: 's1', month: '2025-12', balance: '1000', currency: 'CNY', created_at: '', updated_at: '' },
      { id: 'n1', account_id: 'a1', sub_account_id: 's1', month: '2026-01', balance: '1500', currency: 'CNY', created_at: '', updated_at: '' },
      { id: 'n2', account_id: 'a1', sub_account_id: 's1', month: '2026-02', balance: '1300', currency: 'CNY', created_at: '', updated_at: '' },
      { id: 'n3', account_id: 'a1', sub_account_id: 's1', month: '2026-03', balance: '1800', currency: 'CNY', created_at: '', updated_at: '' },
    ] as any)
    await db.monthlyReviews.bulkAdd([
      { month: '2026-01', note: '发年终奖了', tags: ['奖金', '工资'], created_at: '', updated_at: '' },
      { month: '2026-02', note: '春节旅游支出', tags: ['大额支出'], created_at: '', updated_at: '' },
      { month: '2026-03', note: '三月正常发薪', tags: ['工资'], created_at: '', updated_at: '' },
    ] as any)

    render(
      <I18nProvider>
        <MemoryRouter initialEntries={['/review']}>
          <Routes>
            <Route path="/review" element={<ReviewPage />} />
            <Route path="/review/:month" element={<ReviewPage />} />
          </Routes>
        </MemoryRouter>
      </I18nProvider>,
    )

    const annualBtn = await waitFor(() => screen.getByRole('button', { name: '年度复盘' }))
    fireEvent.click(annualBtn)

    await waitFor(() => expect(screen.getByText('截至 2026年3月 净资产')).toBeTruthy())
    expect(screen.getByText('¥1,800.00')).toBeTruthy()
    expect(screen.getByText('3 个月')).toBeTruthy()
    expect(screen.getByText('2026年2月')).toBeTruthy()
    expect(screen.getByText('-¥200.00')).toBeTruthy()

    // 标签频次统计：工资 ×2、奖金 ×1
    const salaryTag = screen.getByRole('button', { name: /工资 ×2/ })
    expect(salaryTag).toBeTruthy()
    fireEvent.click(salaryTag)

    // 过滤后应保留「发年终奖了」和「三月正常发薪」，隐藏「春节旅游支出」
    expect(screen.getByText('发年终奖了')).toBeTruthy()
    expect(screen.getByText('三月正常发薪')).toBeTruthy()
    expect(screen.queryByText('春节旅游支出')).toBeNull()

    // 点击「发年终奖了」跳转回 2026年1月 月度复盘
    fireEvent.click(screen.getByText('发年终奖了'))
    await waitFor(() => expect(screen.getByRole('button', { name: /2026年1月/ })).toBeTruthy())
  })
})
