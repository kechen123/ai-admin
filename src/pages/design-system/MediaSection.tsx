import { useState } from 'react'
import { Image } from '@douyinfe/semi-ui-19'
import { ImageOff } from 'lucide-react'
import { ImageViewer } from '@/shared/images/ImageViewer'
import { FileUpload } from '@/shared/uploads/FileUpload'
import type { FileUploadRequest } from '@/shared/uploads/FileUpload'
import { ImageUpload } from '@/shared/uploads/ImageUpload'
import coffeeOnWhite from './assets/coffee-on-white.jpg'
import coffeeAndPencil from './assets/coffee-and-pencil.jpg'

const imageTypes = ['image/jpeg', 'image/png', 'image/webp']
const fileTypes = [...imageTypes, 'application/pdf', '.jpg', '.jpeg', '.png', '.webp', '.pdf'].join(',')
const maxFileSizeKB = 5 * 1024

const gallery = [
  // Ronaldo Arthur Vidal · https://unsplash.com/photos/Cdz_lvnl37k
  { src: coffeeOnWhite, alt: '白底咖啡杯' },
  // https://unsplash.com/photos/tXYg4Zx7kSU
  { src: coffeeAndPencil, alt: '深色桌面的咖啡与铅笔' },
]

function readDemoFile(file: File, signal: AbortSignal, mode: 'readAsArrayBuffer' | 'readAsDataURL',
  onProgress?: FileUploadRequest['onProgress']) {
  return new Promise<FileReader['result']>((resolve, reject) => {
    if (signal.aborted) { reject(signal.reason); return }
    const reader = new FileReader()
    const abort = () => reader.abort()
    signal.addEventListener('abort', abort, { once: true })
    reader.onloadend = () => signal.removeEventListener('abort', abort)
    reader.onprogress = ({ loaded, total }) => onProgress?.(loaded, total)
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('文件读取失败，请重试。'))
    reader.onabort = () => reject(signal.reason)
    reader[mode](file)
  })
}

async function readLocalAttachment(file: File, { signal, onProgress }: FileUploadRequest) {
  await readDemoFile(file, signal, 'readAsArrayBuffer', onProgress)
}

async function readLocalImage(file: File, signal: AbortSignal) {
  if (!imageTypes.includes(file.type)) throw new Error('请选择 JPG、PNG 或 WebP 图片。')
  if (file.size > maxFileSizeKB * 1024) throw new Error('图片超过 5 MB，请缩小后重试。')
  const source = await readDemoFile(file, signal, 'readAsDataURL')
  if (typeof source !== 'string') throw new Error('无法读取这张图片，请重新选择。')
  return source
}

export function MediaSection() {
  const [image, setImage] = useState('')
  const [preview, setPreview] = useState<{ index: number; trigger: HTMLButtonElement } | null>(null)

  return (
    <section className="ds-section ds-section--wide" aria-labelledby="ds-media-title">
      <h2 className="ds-section__title" id="ds-media-title">上传与图片</h2>
      <div className="ds-media-grid">
        <div className="ds-example" role="group" aria-labelledby="ds-image-upload-title">
          <h3 className="ds-example__title" id="ds-image-upload-title">图片上传</h3>
          <ImageUpload label="示例图片" accept={imageTypes.join(',')} value={image} onChange={setImage}
            hint="可拖入 1 张 JPG、PNG 或 WebP，最大 5 MB。" prepareImage={readLocalImage} />
        </div>

        <div className="ds-example" role="group" aria-labelledby="ds-upload-title">
          <h3 className="ds-example__title" id="ds-upload-title">文件上传</h3>
          <FileUpload accept={fileTypes} typesLabel="JPG、PNG、WebP 或 PDF" maxSizeKB={maxFileSizeKB} limit={3}
            uploadFile={readLocalAttachment} successText="已读取" emptyText="示例在当前页面读取文件。" />
        </div>

        <div className="ds-example ds-example--gallery" role="group" aria-labelledby="ds-gallery-title">
          <h3 className="ds-example__title" id="ds-gallery-title">图片预览</h3>
          <div className="ds-gallery">
            {gallery.map(({ src, alt }, index) => (
              <button key={src} type="button" className="ds-gallery__thumbnail" aria-label={`预览${alt}`}
                aria-haspopup="dialog" onClick={(event) => setPreview({ index, trigger: event.currentTarget })}>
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
          <p className="ds-example__hint">点击缩略图全屏查看。滚轮可缩放，左右方向键可切换图片。</p>
          {preview ? <ImageViewer images={gallery} label="图片预览" initialIndex={preview.index}
            returnFocusTo={preview.trigger} onClose={() => setPreview(null)} /> : null}
        </div>
      </div>
    </section>
  )
}
