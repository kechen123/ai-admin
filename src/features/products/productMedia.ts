import { isProductCover, productCoverInputLimit, productCoverTypes } from './productCover'

export async function prepareProductCover(file: File) {
  if (!productCoverTypes.includes(file.type)) throw new Error('请选择 JPG、PNG 或 WebP 图片。')
  if (file.size > productCoverInputLimit) throw new Error('封面不能超过 5 MB，请缩小后重试。')
  const image = await createImageBitmap(file).catch(() => { throw new Error('无法读取这张图片，请换一张重试。') })
  try {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (context) {
      for (const side of [480, 320, 240]) {
        const scale = Math.min(1, side / Math.max(image.width, image.height))
        canvas.width = Math.max(1, Math.round(image.width * scale))
        canvas.height = Math.max(1, Math.round(image.height * scale))
        context.drawImage(image, 0, 0, canvas.width, canvas.height)
        const source = canvas.toDataURL('image/webp', 0.8)
        if (isProductCover(source)) return source
      }
    }
    throw new Error('无法生成封面，请选择另一张图片。')
  } finally {
    image.close()
  }
}
