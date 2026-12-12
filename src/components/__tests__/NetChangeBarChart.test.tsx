import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { I18nProvider } from '@/lib/i18n'
import NetChangeBarChart from '@/components/NetChangeBarChart'
import type { Account, SubAccount, Snapshot } from '@/types'

const { captured } = vi.hoisted(() => ({
  captured: [] as { option: any; onEvents?: Record<string, (p: any) => void> }[],
}))

vi.mock('@/components/EChart', () => ({
  default: ({ option, onEvents }: { option: any; onEvents?: Record<string, (p: any) => void> }) => {
    captured.push({ option, onEvents })
    return <div data-testid="net-change-bar-chart" />
  },
}))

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
beforeEach(() => {
  captured.length = 0
})

function account(over: Partial<Account> = {}): Account {
  return {
    id: 'a1', name: '招商银行', icon: 'wallet', color: '#000', type: 'asset', category: 'cash',
    currency: 'CNY', include_in_networth: true, hidden: false, archived: false,
    sort_order: 0, created_at: '', updated_at: '', ...over,
  }
}

function sub(over: Partial<SubAccount> = {}): SubAccount {
  return {
    id: 's1', account_id: 'a1', name: '活期', type: 'asset', category: 'cash', currency: 'CNY',
    include_in_networth: true, archived: false, sort_order: 0, created_at: '', updated_at: '', ...over,
  }
}

function snap(over: Partial<Snapshot>): Snapshot {
  return { id: 'n', account_id: 'a1', sub_account_id: 's1', month: '2026-07', balance: '0', currency: 'CNY', created_at: '', updated_at: '', ...over }
}

describe('NetChangeBarChart 月度净变动柱状图', () => {
  it('不足 2 个月数据时显示空态提示', () => {
    render(
      <I18nProvider>
        <NetChangeBarChart
          accounts={[account()]}
          subAccounts={[sub()]}
          snapshots={[snap({ id: 'n1', month: '2026-07', balance: '1000' })]}
          rates={[]}
          base="CNY"
          hide={false}
          invertColor={false}
        />
      </I18nProvider>,
    )
    expect(screen.getByText('至少需要 2 个月的数据才能展示月度变动')).toBeTruthy()
    expect(captured).toHaveLength(0)
  })

  it('正确计算每月净变动、区间月均、正增长月数，并支持隐私遮挡、涨跌反转与点击回调', () => {
    const accounts = [account()]
    const subAccounts = [sub()]
    // 07月: 1000 -> 08月: 1600 (+600) -> 09月: 1400 (-200) -> 平均 +200，1/2 个月正增长
    const snapshots = [
      snap({ id: 'n1', month: '2026-07', balance: '1000' }),
      snap({ id: 'n2', month: '2026-08', balance: '1600' }),
      snap({ id: 'n3', month: '2026-09', balance: '1400' }),
    ]
    const onMonthClick = vi.fn()

    const { rerender } = render(
      <I18nProvider>
        <NetChangeBarChart
          accounts={accounts}
          subAccounts={subAccounts}
          snapshots={snapshots}
          rates={[]}
          base="CNY"
          hide={false}
          invertColor={false}
          onMonthClick={onMonthClick}
        />
      </I18nProvider>,
    )

    expect(screen.getByText('+¥200.00')).toBeTruthy()
    expect(screen.getByText('1/2 个月正增长')).toBeTruthy()

    const opt = captured[0].option
    expect(opt.xAxis.data).toEqual(['2026-08', '2026-09'])
    expect(opt.series[0].data[0].value).toBe(600)
    expect(opt.series[0].data[0].itemStyle.color).toBe('#ef4444') // 默认红涨
    expect(opt.series[0].data[1].value).toBe(-200)
    expect(opt.series[0].data[1].itemStyle.color).toBe('#10b981') // 默认绿跌
    expect(opt.series[0].markLine.data[0].yAxis).toBe(200)
    expect(opt.series[0].markLine.label.show).toBe(true)

    // 点击第二根柱子应触发 2026-09
    captured[0].onEvents?.click({ dataIndex: 1 })
    expect(onMonthClick).toHaveBeenCalledWith('2026-09')

    // 切换隐私模式 + 反转配色
    rerender(
      <I18nProvider>
        <NetChangeBarChart
          accounts={accounts}
          subAccounts={subAccounts}
          snapshots={snapshots}
          rates={[]}
          base="CNY"
          hide={true}
          invertColor={true}
          onMonthClick={onMonthClick}
        />
      </I18nProvider>,
    )

    expect(screen.queryByText('+¥200.00')).toBeNull()
    expect(screen.getByText('****')).toBeTruthy()
    expect(screen.getByText('1/2 个月正增长')).toBeTruthy()

    const optHidden = captured[captured.length - 1].option
    expect(optHidden.series[0].data[0].itemStyle.color).toBe('#10b981') // 反转后绿涨
    expect(optHidden.series[0].data[1].itemStyle.color).toBe('#ef4444') // 反转后红跌
    expect(optHidden.series[0].markLine.label.show).toBe(false)
  })
})
