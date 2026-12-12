import { useEffect, useRef, useState } from 'react'
import { X, ZoomIn, ZoomOut, Check } from 'lucide-react'
import { cropImageToDataUrl } from '@/lib/icon-image'
import { useTranslation } from '@/lib/i18n'

const VIEW_SIZE = 240
const MIN_ZOOM = 1
const MAX_ZOOM = 4

interface Props {
  file: File
  onConfirm: (dataUrl: string) => void
  onCancel: () => void
  onError?: () => void
}

export default function IconCropModal({ file, onConfirm, onCancel, onError }: Props) {
  const { t } = useTranslation()
  const [imgUrl, setImgUrl] = useState<string>('')
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null)
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const imgRef = useRef<HTMLImageElement | null>(null)
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null)

  useEffect(() => {
    const url = URL.createObjectURL(file)
    setImgUrl(url)
    setZoom(1)
    setOffset({ x: 0, y: 0 })
    setNaturalSize(null)
    return () => {
      URL.revokeObjectURL(url)
    }
  }, [file])

  const baseScale = naturalSize
    ? Math.max(VIEW_SIZE / naturalSize.w, VIEW_SIZE / naturalSize.h)
    : 1
  const totalScale = baseScale * zoom
  const dispW = naturalSize ? naturalSize.w * totalScale : VIEW_SIZE
  const dispH = naturalSize ? naturalSize.h * totalScale : VIEW_SIZE

  function clampOffset(x: number, y: number, z: number) {
    if (!naturalSize) return { x: 0, y: 0 }
    const s = baseScale * z
    const maxX = Math.max(0, (naturalSize.w * s - VIEW_SIZE) / 2)
    const maxY = Math.max(0, (naturalSize.h * s - VIEW_SIZE) / 2)
    return {
      x: Math.min(maxX, Math.max(-maxX, x)),
      y: Math.min(maxY, Math.max(-maxY, y)),
    }
  }

  function updateZoom(nextZoom: number) {
    const clampedZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, nextZoom))
    setZoom(clampedZoom)
    setOffset((cur) => clampOffset(cur.x, cur.y, clampedZoom))
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId)
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    }
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragRef.current) return
    const dx = e.clientX - dragRef.current.startX
    const dy = e.clientY - dragRef.current.startY
    setOffset(clampOffset(dragRef.current.origX + dx, dragRef.current.origY + dy, zoom))
  }

  function handlePointerUp() {
    dragRef.current = null
  }

  function handleConfirm() {
    const img = imgRef.current
    if (!img || !naturalSize) return
    const imgLeft = (VIEW_SIZE - dispW) / 2 + offset.x
    const imgTop = (VIEW_SIZE - dispH) / 2 + offset.y
    const sx = Math.max(0, -imgLeft / totalScale)
    const sy = Math.max(0, -imgTop / totalScale)
    const sSize = VIEW_SIZE / totalScale
    try {
      const dataUrl = cropImageToDataUrl(img, { sx, sy, sSize }, 96)
      onConfirm(dataUrl)
    } catch {
      onError?.()
    }
  }

  const imgLeft = (VIEW_SIZE - dispW) / 2 + offset.x
  const imgTop = (VIEW_SIZE - dispH) / 2 + offset.y

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4 animate-backdrop-in"
      onClick={onCancel}
    >
      <div
        className="card w-full max-w-sm p-5 animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-1">
          <h3 className="font-semibold">{t('account_edit.crop_title')}</h3>
          <button type="button" onClick={onCancel} className="p-1 text-slate-400 hover:text-slate-600">
            <X size={20} />
          </button>
        </div>
        <p className="text-xs text-slate-400 mb-4">{t('account_edit.crop_hint')}</p>

        {/* 裁剪视口 */}
        <div className="flex justify-center mb-4">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onWheel={(e) => {
              e.preventDefault()
              updateZoom(zoom + (e.deltaY < 0 ? 0.15 : -0.15))
            }}
            className="relative overflow-hidden rounded-2xl bg-slate-100 dark:bg-slate-800 border-2 border-brand-500/70 cursor-grab active:cursor-grabbing touch-none select-none"
            style={{ width: VIEW_SIZE, height: VIEW_SIZE }}
          >
            {imgUrl && (
              <img
                ref={imgRef}
                src={imgUrl}
                alt=""
                draggable={false}
                onLoad={(e) => {
                  const el = e.currentTarget
                  const w = el.naturalWidth || el.width
                  const h = el.naturalHeight || el.height
                  if (!w || !h) {
                    onError?.()
                    return
                  }
                  setNaturalSize({ w, h })
                }}
                onError={() => onError?.()}
                className="absolute max-w-none pointer-events-none"
                style={{
                  width: dispW,
                  height: dispH,
                  left: imgLeft,
                  top: imgTop,
                }}
              />
            )}
            {/* 十字辅助参考线 */}
            <div className="pointer-events-none absolute inset-0">
              <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/25" />
              <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/25" />
              <div className="absolute top-1/3 left-0 right-0 h-px bg-white/25" />
              <div className="absolute top-2/3 left-0 right-0 h-px bg-white/25" />
            </div>
          </div>
        </div>

        {/* 缩放控制 */}
        <div className="flex items-center gap-2.5 mb-5">
          <button
            type="button"
            onClick={() => updateZoom(zoom - 0.2)}
            disabled={zoom <= MIN_ZOOM}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
            aria-label={t('account_edit.crop_zoom')}
          >
            <ZoomOut size={16} />
          </button>
          <input
            type="range"
            min={MIN_ZOOM}
            max={MAX_ZOOM}
            step={0.05}
            value={zoom}
            onChange={(e) => updateZoom(parseFloat(e.target.value))}
            className="flex-1 accent-brand-600"
          />
          <button
            type="button"
            onClick={() => updateZoom(zoom + 0.2)}
            disabled={zoom >= MAX_ZOOM}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
            aria-label={t('account_edit.crop_zoom')}
          >
            <ZoomIn size={16} />
          </button>
        </div>

        <div className="flex gap-2">
          <button type="button" onClick={onCancel} className="btn-secondary flex-1 py-2.5">
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!naturalSize}
            className="btn-primary flex-1 py-2.5"
          >
            <Check size={16} /> {t('common.confirm')}
          </button>
        </div>
      </div>
    </div>
  )
}
