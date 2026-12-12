// @vitest-environment node
import 'fake-indexeddb/auto'
import { describe, it, expect, beforeEach } from 'vitest'
import { db } from '@/db'
import { applyImportData, collectExportData } from '../backup'
import { encryptVault, decryptVault, isVaultBlob } from '../crypto'

// 图标在库里就是一段 data URL 字符串。这里只关心字符串能否逐字节往返，
// 所以用带前后缀的样本即可，不需要是能解码的真实图片。
const ICON_A = 'data:image/webp;base64,UklGRlwCAABXRUJQVlA4IE8CAADQkQGdASpgAGAAA' // 账户图标
const ICON_S = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAYAAABtF1i4' // 子账户图标
const iso = '2026-12-06T10:00:00.000Z'

beforeEach(async () => {
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) await t.clear()
  })
})

describe('自定义图标随加密备份往返', () => {
  it('collectExportData → encryptVault → decryptVault → applyImportData 后 icon 原样保留', async () => {
    await db.accounts.add({
      id: 'a1', name: '招商银行', icon: ICON_A, color: '#3b82f6', type: 'asset',
      category: 'cash', currency: 'CNY', include_in_networth: true,
      archived: false, hidden: false, sort_order: 0, created_at: iso, updated_at: iso,
    } as any)
    await db.subAccounts.add({
      id: 's1', account_id: 'a1', name: '活期', icon: ICON_S, color: '#22c55e', type: 'asset',
      category: 'cash', currency: 'CNY', include_in_networth: true,
      archived: false, sort_order: 0, created_at: iso, updated_at: iso,
    } as any)

    const exported = await collectExportData()
    expect(exported.accounts[0].icon).toBe(ICON_A)
    expect(exported.sub_accounts?.[0].icon).toBe(ICON_S)

    const { blob, keyFile } = await encryptVault(exported, 'correct horse battery', 'vault-test', 1)
    // 模拟写盘再读盘
    const roundTripped = JSON.parse(JSON.stringify(blob))
    expect(isVaultBlob(roundTripped)).toBe(true)

    // 明文不应出现图标内容
    expect(JSON.stringify(roundTripped)).not.toContain('data:image/')

    const decrypted = await decryptVault(roundTripped, { password: 'correct horse battery' })
    expect(decrypted.accounts[0].icon).toBe(ICON_A)
    expect(decrypted.sub_accounts?.[0].icon).toBe(ICON_S)

    // 清空后按备份还原（overwrite）
    await db.transaction('rw', db.tables, async () => {
      for (const t of db.tables) await t.clear()
    })
    await applyImportData(decrypted, 'overwrite')

    const acc = await db.accounts.get('a1')
    const sub = await db.subAccounts.get('s1')
    expect(acc?.icon).toBe(ICON_A)
    expect(sub?.icon).toBe(ICON_S)
    expect(acc?.color).toBe('#3b82f6')
    expect(sub?.color).toBe('#22c55e')
    expect(Object.keys(keyFile).length).toBeGreaterThan(0)
  }, 120000)
})
