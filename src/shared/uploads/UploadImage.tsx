import { Image } from '@douyinfe/semi-ui-19'
import { ImageOff } from 'lucide-react'
import './uploads.css'

export function UploadImage({ source, alt }: { source: string; alt: string }) {
  return <Image src={source} alt={alt} preview={false} width="100%" height="100%" imgCls="upload-image__photo"
    fallback={<span className="upload-image__fallback"><ImageOff size={18} aria-hidden="true" />图片加载失败</span>} />
}
