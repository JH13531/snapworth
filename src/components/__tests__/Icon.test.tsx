import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { Icon } from '@/components/Icon'
import { isImageIcon, validateIconImageFile } from '@/lib/icon-image'

afterEach(cleanup)

describe('Icon 自定义图标渲染', () => {
  it('内置 Lucide 图标正常渲染为 SVG', () => {
    const { container } = render(<Icon name="wallet" size={20} />)
    expect(container.querySelector('svg')).toBeTruthy()
  })

  it('Emoji 渲染为对应字符', () => {
    render(<Icon name="🏦" size={20} />)
    expect(screen.getByText('🏦')).toBeTruthy()
  })

  it('自定义 1~2 字缩写渲染为文本徽章（超过 2 字自动截断为前 2 字）', () => {
    const { rerender } = render(<Icon name="招" size={20} />)
    expect(screen.getByText('招')).toBeTruthy()

    rerender(<Icon name="IBKR" size={20} />)
    expect(screen.getByText('IB')).toBeTruthy()
  })

  it('data:image/... 渲染为 img 图片且 isImageIcon 返回 true', () => {
    const dataUrl = 'data:image/png;base64,iVBORw0KGgo='
    expect(isImageIcon(dataUrl)).toBe(true)
    expect(isImageIcon('wallet')).toBe(false)

    const { container } = render(<Icon name={dataUrl} size={20} />)
    const img = container.querySelector('img')
    expect(img).toBeTruthy()
    expect(img?.getAttribute('src')).toBe(dataUrl)
  })

  it('validateIconImageFile 拒绝非图片或超过 5MB 的文件', () => {
    const valid = new File([new Uint8Array(1024)], 'logo.png', { type: 'image/png' })
    expect(() => validateIconImageFile(valid)).not.toThrow()

    const badType = new File(['hello'], 'note.txt', { type: 'text/plain' })
    expect(() => validateIconImageFile(badType)).toThrow('INVALID_ICON_IMAGE')

    const tooLarge = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'big.png', { type: 'image/png' })
    expect(() => validateIconImageFile(tooLarge)).toThrow('INVALID_ICON_IMAGE')
  })
})
