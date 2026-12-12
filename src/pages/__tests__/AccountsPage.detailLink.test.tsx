import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { I18nProvider } from '@/lib/i18n'
import { db } from '@/db'
import AccountsPage from '@/pages/AccountsPage'
import { useSettingsStore } from '@/store/settings'

vi.mock('@/components/Toast', () => ({ useToast: () => ({ toast: vi.fn() }) }))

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
})

describe('AccountsPage 账户详情直达入口', () => {
  it('展开账户卡片后应提供直达 /accounts/:id 的详情链接', async () => {
    render(
      <I18nProvider>
        <MemoryRouter>
          <AccountsPage />
        </MemoryRouter>
      </I18nProvider>,
    )
    const cardBtn = await waitFor(() => screen.getByText('招商银行'))
    fireEvent.click(cardBtn)
    const link = await waitFor(() => screen.getByRole('link', { name: /查看趋势与明细/ }))
    expect(link.getAttribute('href')).toBe('/accounts/a1')
  })

  it('有至少 2 个月快照时显示迷你折线，只有 1 个月时不显示', async () => {
    await db.snapshots.add({
      id: 'n1', account_id: 'a1', sub_account_id: 's1', month: '2026-08',
      balance: '1000', currency: 'CNY', created_at: '', updated_at: '',
    } as any)

    const { container, rerender } = render(
      <I18nProvider>
        <MemoryRouter>
          <AccountsPage />
        </MemoryRouter>
      </I18nProvider>,
    )

    await waitFor(() => expect(screen.getByText('¥1,000.00')).toBeTruthy())
    expect(container.querySelector('svg[width="52"][height="20"]')).toBeNull()

    await db.snapshots.add({
      id: 'n2', account_id: 'a1', sub_account_id: 's1', month: '2026-09',
      balance: '1250', currency: 'CNY', created_at: '', updated_at: '',
    } as any)

    rerender(
      <I18nProvider>
        <MemoryRouter>
          <AccountsPage />
        </MemoryRouter>
      </I18nProvider>,
    )

    await waitFor(() => expect(container.querySelector('svg[width="52"][height="20"]')).toBeTruthy())
  })
})
