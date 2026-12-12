const MAX_ICON_FILE_BYTES = 5 * 1024 * 1024

export function isImageIcon(name?: string): boolean {
  return typeof name === 'string' && name.startsWith('data:image/')
}

export function validateIconImageFile(file: File): void {
  if (!file.type.startsWith('image/') || file.size > MAX_ICON_FILE_BYTES) {
    throw new Error('INVALID_ICON_IMAGE')
  }
}

export function cropImageToDataUrl(
  img: HTMLImageElement,
  crop: { sx: number; sy: number; sSize: number },
  outSize = 96,
): string {
  const canvas = document.createElement('canvas')
  canvas.width = outSize
  canvas.height = outSize
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('CANVAS_UNAVAILABLE')

  ctx.drawImage(img, crop.sx, crop.sy, crop.sSize, crop.sSize, 0, 0, outSize, outSize)

  const webp = canvas.toDataURL('image/webp', 0.85)
  if (webp.startsWith('data:image/webp')) return webp
  return canvas.toDataURL('image/png')
}

/**
 * 将用户上传的图片居中裁剪为正方形并压缩为 96×96 小图（优先 WebP，回退 PNG），
 * 直接存入 Account.icon / SubAccount.icon，既保留在加密备份中又避免体积膨胀。
 */
export async function compressIconImage(file: File, size = 96): Promise<string> {
  validateIconImageFile(file)

  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('INVALID_ICON_IMAGE'))
      el.src = url
    })

    const w = img.naturalWidth || img.width
    const h = img.naturalHeight || img.height
    const side = Math.min(w, h)
    if (!side) throw new Error('INVALID_ICON_IMAGE')

    const sx = (w - side) / 2
    const sy = (h - side) / 2
    return cropImageToDataUrl(img, { sx, sy, sSize: side }, size)
  } finally {
    URL.revokeObjectURL(url)
  }
}
