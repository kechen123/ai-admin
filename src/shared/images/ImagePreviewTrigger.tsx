import { useState } from 'react'
import type { ReactNode } from 'react'
import { ImageViewer } from './ImageViewer'
import type { PreviewImageSource } from './ImageViewer'

export function ImagePreviewTrigger({ image, className, children }: {
  image: PreviewImageSource
  className?: string
  children: ReactNode
}) {
  const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null)
  const label = `预览${image.alt}`

  return (
    <>
      <button type="button" className={className} aria-label={label} aria-haspopup="dialog" title={label}
        onClick={(event) => setTrigger(event.currentTarget)}>
        {children}
      </button>
      {trigger ? <ImageViewer images={[image]} label={label}
        returnFocusTo={trigger} onClose={() => setTrigger(null)} /> : null}
    </>
  )
}
