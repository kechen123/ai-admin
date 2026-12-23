import { useLayoutEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, ImageOff, Maximize, RotateCw, X, ZoomIn, ZoomOut } from 'lucide-react'
import './image-viewer.css'

export interface PreviewImageSource {
  src: string
  alt: string
}

interface ImageViewerProps {
  images: readonly PreviewImageSource[]
  label: string
  initialIndex?: number
  returnFocusTo: HTMLElement
  onClose: () => void
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

const center = { x: 0, y: 0 }

export function ImageViewer({ images, label, initialIndex = 0, returnFocusTo, onClose }: ImageViewerProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const [index, setIndex] = useState(initialIndex)
  const activeIndex = clamp(index, 0, images.length - 1)
  const image = images[activeIndex]
  const hasImage = Boolean(image)

  useLayoutEffect(() => {
    const element = dialog.current
    if (!element || element.open) return
    element.showModal()
    closeButton.current?.focus({ preventScroll: true })
  }, [hasImage])

  function close() {
    dialog.current?.close()
    onClose()
    if (returnFocusTo.isConnected) returnFocusTo.focus({ preventScroll: true })
  }

  function step(offset: number) {
    setIndex(clamp(activeIndex + offset, 0, images.length - 1))
  }

  if (!image) return null
  return (
    <dialog ref={dialog} className="image-viewer" aria-label={label}
      onCancel={(event) => { event.preventDefault(); close() }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') event.stopPropagation()
        if (images.length > 1 && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
          event.preventDefault()
          step(event.key === 'ArrowLeft' ? -1 : 1)
        }
      }}>
      <header className="image-viewer__header">
        <div className="image-viewer__caption" aria-live="polite">
          <span>{image.alt}</span>
          {images.length > 1 ? <span>{activeIndex + 1} / {images.length}</span> : null}
        </div>
        <div className="image-viewer__navigation">
          {images.length > 1 ? <>
            <button type="button" aria-label="上一张" title="上一张" className="image-viewer__button"
              disabled={activeIndex === 0} onClick={() => step(-1)}><ChevronLeft size={20} aria-hidden="true" /></button>
            <button type="button" aria-label="下一张" title="下一张" className="image-viewer__button"
              disabled={activeIndex + 1 === images.length} onClick={() => step(1)}><ChevronRight size={20} aria-hidden="true" /></button>
          </> : null}
          <button ref={closeButton} type="button" className="image-viewer__button" aria-label="关闭图片预览"
            title="关闭图片预览" onClick={close}><X size={22} aria-hidden="true" /></button>
        </div>
      </header>
      <ImageViewport key={`${activeIndex}:${image.src}`} image={image} close={close} />
    </dialog>
  )
}

function ImageViewport({ image, close }: { image: PreviewImageSource; close: () => void }) {
  const stage = useRef<HTMLDivElement>(null)
  const drag = useRef<{ pointer: number; x: number; y: number }>(null)
  const [viewport, setViewport] = useState({ width: 0, height: 0 })
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number }>()
  const [failed, setFailed] = useState(false)
  const [zoom, setZoom] = useState<number | null>(null)
  const [rotation, setRotation] = useState(0)
  const [offset, setOffset] = useState(center)
  const sideways = rotation % 180 !== 0
  const rotatedWidth = (sideways ? naturalSize?.height : naturalSize?.width) || 1
  const rotatedHeight = (sideways ? naturalSize?.width : naturalSize?.height) || 1
  const fit = Math.min(1, (viewport.width || 1) / rotatedWidth, (viewport.height || 1) / rotatedHeight)
  const minZoom = Math.min(fit, 0.25)
  const maxZoom = 5
  const scale = zoom ?? fit
  const boundX = Math.max(0, (rotatedWidth * scale - viewport.width) / 2)
  const boundY = Math.max(0, (rotatedHeight * scale - viewport.height) / 2)
  const canPan = boundX > 0 || boundY > 0
  const ready = Boolean(naturalSize && viewport.width && viewport.height && !failed)
  const x = clamp(offset.x, -boundX, boundX)
  const y = clamp(offset.y, -boundY, boundY)

  useLayoutEffect(() => {
    const element = stage.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setViewport({ width, height })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  function zoomBy(factor: number) {
    if (!ready) return
    setZoom((current) => clamp((current ?? fit) * factor, minZoom, maxZoom))
    setOffset({ x, y })
  }

  function reset() {
    setZoom(null)
    setRotation(0)
    setOffset(center)
  }

  return (
    <>
      <div ref={stage} className="image-viewer__stage"
        onClick={(event) => { if (event.target === event.currentTarget) close() }}
        onWheel={(event) => { if (event.deltaY) zoomBy(event.deltaY < 0 ? 1.2 : 1 / 1.2) }}>
        {failed ? (
          <p className="image-viewer__message" role="status"><ImageOff size={22} aria-hidden="true" />图片加载失败</p>
        ) : (
          <>
            {!ready ? <p className="image-viewer__message" role="status">正在加载图片…</p> : null}
            <img src={image.src} alt={image.alt} className="image-viewer__image" draggable={false}
              data-pannable={ready && canPan}
              style={{
                visibility: ready ? 'visible' : 'hidden',
                width: (naturalSize?.width ?? 0) * scale,
                height: (naturalSize?.height ?? 0) * scale,
                transform: `translate(${x}px, ${y}px) rotate(${rotation}deg)`,
              }}
              onLoad={(event) => {
                const { naturalWidth, naturalHeight } = event.currentTarget
                setNaturalSize({ width: naturalWidth, height: naturalHeight })
              }}
              onError={() => setFailed(true)}
              onPointerDown={(event) => {
                if (!canPan || drag.current || event.button !== 0) return
                event.currentTarget.setPointerCapture(event.pointerId)
                drag.current = { pointer: event.pointerId, x: event.clientX - x, y: event.clientY - y }
              }}
              onPointerMove={(event) => {
                const origin = drag.current
                if (origin?.pointer !== event.pointerId) return
                setOffset({
                  x: clamp(event.clientX - origin.x, -boundX, boundX),
                  y: clamp(event.clientY - origin.y, -boundY, boundY),
                })
              }}
              onLostPointerCapture={() => { drag.current = null }} />
          </>
        )}
      </div>
      <div className="image-viewer__toolbar" role="group" aria-label="图片预览操作">
        <button type="button" aria-label="缩小" title="缩小" className="image-viewer__button"
          disabled={!ready || scale <= minZoom} onClick={() => zoomBy(1 / 1.2)}><ZoomOut size={20} aria-hidden="true" /></button>
        <output className="image-viewer__scale" aria-label="缩放比例">{ready ? `${Math.round(scale * 100)}%` : '—'}</output>
        <button type="button" aria-label="放大" title="放大" className="image-viewer__button"
          disabled={!ready || scale >= maxZoom} onClick={() => zoomBy(1.2)}><ZoomIn size={20} aria-hidden="true" /></button>
        <button type="button" aria-label="向右旋转" title="向右旋转" className="image-viewer__button" disabled={!ready}
          onClick={() => { setRotation((current) => (current + 90) % 360); setOffset(center) }}>
          <RotateCw size={18} aria-hidden="true" />
        </button>
        <button type="button" aria-label="重置视图" title="重置视图" className="image-viewer__button"
          disabled={!ready} onClick={reset}><Maximize size={18} aria-hidden="true" /></button>
      </div>
    </>
  )
}
