import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, waitFor, cleanup, fireEvent } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { I18nProvider } from '@/lib/i18n'
import { ToastProvider } from '@/components/Toast'
import { db } from '@/db'
import AccountEditPage from '@/pages/AccountEditPage'
import { useSettingsStore } from '@/store/settings'

vi.hoisted(() => {
  if (!window.matchMedia) {
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    })) as any
  }
})

afterEach(cleanup)

const NAME_PLACEHOLDER = '例如：招商银行、支付宝余额'

function renderAt(path: string) {
  return render(
    <I18nProvider>
      <ToastProvider>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/accounts/new" element={<AccountEditPage />} />
            <Route path="/accounts/:id/edit" element={<AccountEditPage />} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </I18nProvider>,
  )
}

beforeEach(async () => {
  useSettingsStore.setState({
    settings: { base_currency: 'CNY', language: 'zh', onboarded: true } as any,
    ready: true,
    loading: false,
  } as any)
  await db.accounts.clear()
  await db.subAccounts.clear()
  await db.snapshots.clear()
  await db.accounts.add({
    id: 'a1', name: '招商银行', icon: 'wallet', color: '#10b981',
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

describe('AccountEditPage 主账户名唯一', () => {
  it('新建时不允许与其他账户重名', async () => {
    renderAt('/accounts/new')
    const input = screen.getByPlaceholderText(NAME_PLACEHOLDER) as HTMLInputElement
    fireEvent.change(input, { target: { value: '招商银行' } })
    fireEvent.click(screen.getByRole('button', { name: '保存' }))

    await waitFor(() => {
      expect(screen.getByText(/已有同名账户「招商银行」/)).toBeTruthy()
    })
    // 没有落库：仍然只有预置的那一个账户
    const all = await db.accounts.toArray()
    expect(all).toHaveLength(1)
  })

  it('名称前后的空格不会绕过校验', async () => {
    renderAt('/accounts/new')
    const input = screen.getByPlaceholderText(NAME_PLACEHOLDER) as HTMLInputElement
    fireEvent.change(input, { target: { value: '  招商银行  ' } })
    fireEvent.click(screen.getByRole('button', { name: '保存' }))

    await waitFor(() => {
      expect(screen.getByText(/已有同名账户/)).toBeTruthy()
    })
    expect(await db.accounts.count()).toBe(1)
  })

  it('编辑自己、保持原名时不应误判为重名', async () => {
    renderAt('/accounts/a1/edit')
    const input = screen.getByPlaceholderText(NAME_PLACEHOLDER) as HTMLInputElement
    // 等 existing 回填
    await waitFor(() => expect(input.value).toBe('招商银行'))

    fireEvent.click(screen.getByRole('button', { name: '保存' }))

    await waitFor(() => {
      expect(screen.queryByText(/已有同名账户/)).toBeNull()
    })
    const acc = await db.accounts.get('a1')
    expect(acc?.name).toBe('招商银行')
  })

  it('历史数据本来就重名时，不改名仍可保存（不因为改个颜色被卡住）', async () => {
    await db.accounts.add({
      id: 'a3', name: '招商银行', icon: 'wallet', color: '#3b82f6',
      type: 'asset', category: 'savings', currency: 'CNY',
      include_in_networth: true, hidden: false, archived: false, sort_order: 2,
      created_at: '', updated_at: '',
    } as any)
    await db.subAccounts.add({
      id: 's3', account_id: 'a3', name: '', type: 'asset', category: 'savings',
      currency: 'CNY', include_in_networth: true, archived: false, sort_order: 0,
      created_at: '', updated_at: '',
    } as any)

    renderAt('/accounts/a1/edit')
    const input = screen.getByPlaceholderText(NAME_PLACEHOLDER) as HTMLInputElement
    await waitFor(() => expect(input.value).toBe('招商银行'))

    fireEvent.click(screen.getByRole('button', { name: '保存' }))

    await waitFor(() => {
      expect(screen.queryByText(/已有同名账户/)).toBeNull()
    })
    expect((await db.accounts.get('a1'))?.name).toBe('招商银行')
  })

  it('编辑时改成另一个已存在的名字会被挡住', async () => {
    await db.accounts.add({
      id: 'a2', name: '支付宝', icon: 'wallet', color: '#0ea5e9',
      type: 'asset', category: 'cash', currency: 'CNY',
      include_in_networth: true, hidden: false, archived: false, sort_order: 1,
      created_at: '', updated_at: '',
    } as any)
    await db.subAccounts.add({
      id: 's2', account_id: 'a2', name: '', type: 'asset', category: 'cash',
      currency: 'CNY', include_in_networth: true, archived: false, sort_order: 0,
      created_at: '', updated_at: '',
    } as any)

    renderAt('/accounts/a1/edit')
    const input = screen.getByPlaceholderText(NAME_PLACEHOLDER) as HTMLInputElement
    await waitFor(() => expect(input.value).toBe('招商银行'))

    fireEvent.change(input, { target: { value: '支付宝' } })
    fireEvent.click(screen.getByRole('button', { name: '保存' }))

    await waitFor(() => expect(screen.getByText(/已有同名账户「支付宝」/)).toBeTruthy())
    expect((await db.accounts.get('a1'))?.name).toBe('招商银行')
  })
})
