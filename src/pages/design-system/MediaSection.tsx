import { useEffect, useRef, useState } from 'react'
import { Banner, Image, ImagePreview, Upload } from '@douyinfe/semi-ui-19'
import type { customRequestArgs } from '@douyinfe/semi-ui-19/lib/es/upload'
import { ImageOff, UploadCloud, X } from 'lucide-react'
import coffeeOnWhite from './assets/coffee-on-white.jpg'
import coffeeAndPencil from './assets/coffee-and-pencil.jpg'

const acceptedTypes = 'image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf'
const maxFileSizeKB = 5 * 1024

const gallery = [
  // Ronaldo Arthur Vidal · https://unsplash.com/photos/Cdz_lvnl37k
  { src: coffeeOnWhite, alt: '白底咖啡杯' },
  // https://unsplash.com/photos/tXYg4Zx7kSU
  { src: coffeeAndPencil, alt: '深色桌面的咖啡与铅笔' },
]
const previewSources = gallery.map((image) => image.src)

function focusPreviewClose(button: HTMLButtonElement | null) {
  if (button) {
    requestAnimationFrame(() => {
      if (button.isConnected) button.focus({ preventScroll: true })
    })
  }
}

function readLocalFile({ fileInstance, onProgress, onSuccess, onError }: customRequestArgs) {
  const reader = new FileReader()
  reader.onprogress = ({ loaded, total }) => {
    if (total > 0) onProgress({ loaded, total })
  }
  reader.onload = () => onSuccess({ local: true })
  reader.onerror = () => onError({ status: 422 })
  reader.readAsArrayBuffer(fileInstance)
}

export function MediaSection() {
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [loadedFile, setLoadedFile] = useState('')
  const [previewIndex, setPreviewIndex] = useState<number | null>(null)
  const previewOpener = useRef<HTMLButtonElement>(null)
  const uploadRef = useRef<Upload>(null)
  const previewOpen = previewIndex !== null
  // 两张示例图都是 600 × 400，预览初次挂载时为边缘翻页控件留出空间。
  const initialZoom = Math.min(1, (window.innerWidth - 80) / 600, (window.innerHeight - 120) / 400)

  useEffect(() => {
    if (!previewOpen) return
    function switchImage(event: KeyboardEvent) {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      if (event.target instanceof Element && event.target.closest('input, [role="slider"]')) return
      event.preventDefault()
      const offset = event.key === 'ArrowRight' ? 1 : -1
      setPreviewIndex((index) => index === null ? null : Math.max(0, Math.min(gallery.length - 1, index + offset)))
    }
    window.addEventListener('keydown', switchImage)
    return () => window.removeEventListener('keydown', switchImage)
  }, [previewOpen])

  function closePreview() {
    setPreviewIndex(null)
    previewOpener.current?.focus({ preventScroll: true })
  }

  return (
    <section className="ds-section ds-section--wide" aria-labelledby="ds-media-title">
      <h2 className="ds-section__title" id="ds-media-title">上传与图片</h2>
      <div className="ds-media-grid">
        <div className="ds-example" role="group" aria-labelledby="ds-upload-title">
          <h3 className="ds-example__title" id="ds-upload-title">文件上传</h3>
          <div onKeyDown={(event) => {
            if (!(event.target instanceof HTMLElement) || !event.target.classList.contains('semi-upload-drag-area')) return
            if (event.key !== 'Enter' && event.key !== ' ') return
            event.preventDefault()
            uploadRef.current?.openFileDialog()
          }}>
            <Upload
              ref={uploadRef}
              action=""
              customRequest={readLocalFile}
              draggable
              multiple
              limit={3}
              showClear
              fileName="demo-attachments"
              accept={acceptedTypes}
              maxSize={maxFileSizeKB}
              dragIcon={<UploadCloud size={24} aria-hidden="true" />}
              dragMainText="点击选择或拖拽文件"
              dragSubText="JPG、PNG、WebP、PDF。每个文件最大 5 MB，最多 3 个。"
              onOpenFileDialog={() => setUploadError(null)}
              onDrop={() => setUploadError(null)}
              onAcceptInvalid={() => setUploadError('文件格式不支持，请选择 JPG、PNG、WebP 或 PDF。')}
              onSizeError={() => setUploadError('文件超过 5 MB，请缩小后重试。')}
              onExceed={() => setUploadError('最多添加 3 个文件，请移除文件后重试。')}
              onError={() => setUploadError('文件读取失败，请重新选择。')}
              onSuccess={(_response, file) => setLoadedFile(file.name)}
              onRemove={() => setLoadedFile('')}
              onClear={() => {
                setLoadedFile('')
                setUploadError(null)
              }}
            />
          </div>
          {uploadError ? <Banner type="danger" description={uploadError} closeIcon={null} /> : null}
          <p className="ds-example__hint" role="status">{loadedFile ? `已读取 ${loadedFile}` : '示例在当前页面读取文件。'}</p>
        </div>

        <div className="ds-example" role="group" aria-labelledby="ds-gallery-title">
          <h3 className="ds-example__title" id="ds-gallery-title">图片预览</h3>
          <div className="ds-gallery">
            {gallery.map(({ src, alt }, index) => (
              <button key={src} type="button" className="ds-gallery__thumbnail" aria-label={`预览${alt}`}
                onClick={(event) => {
                  previewOpener.current = event.currentTarget
                  setPreviewIndex(index)
                }}>
                <Image src={src} alt={alt} preview={false} width="100%" height="100%" imgCls="ds-gallery__image" />
              </button>
            ))}
            <div className="ds-gallery__fallback">
              <Image src="data:image/jpeg;base64,AA==" alt="加载失败示例" preview={false} width="100%" height="100%"
                fallback={(
                  <div className="ds-gallery__placeholder">
                    <ImageOff size={20} aria-hidden="true" />
                    <span>图片加载失败</span>
                  </div>
                )} />
            </div>
          </div>
          <p className="ds-example__hint">点击缩略图可放大预览，使用方向键切换图片。</p>
          <ImagePreview
            src={previewSources}
            visible={previewOpen}
            previewCls="ds-gallery-preview"
            currentIndex={previewIndex ?? 0}
            initialZoom={initialZoom}
            previewTitle={gallery[previewIndex ?? 0]?.alt}
            onChange={setPreviewIndex}
            renderCloseIcon={(
              <button ref={focusPreviewClose} type="button" className="ds-gallery__close" aria-label="关闭图片预览"
                onMouseUp={(event) => event.stopPropagation()} onClick={closePreview}>
                <X size={18} aria-hidden="true" />
              </button>
            )}
            onVisibleChange={(visible) => { if (!visible) closePreview() }}
          />
        </div>
      </div>
    </section>
  )
}
