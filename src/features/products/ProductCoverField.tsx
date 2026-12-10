import type { ComponentProps } from 'react'
import { withField } from '@douyinfe/semi-ui-19'
import { ImageUpload } from '@/shared/uploads/ImageUpload'
import { prepareProductCover } from './productMedia'
import { productCoverTypes } from './productCover'

type CoverInputProps = Pick<ComponentProps<typeof ImageUpload>, 'id' | 'value' | 'onChange' | 'disabled' | 'onPendingChange'>

function CoverInput(props: CoverInputProps) {
  return <ImageUpload {...props} label="商品封面" accept={productCoverTypes.join(',')} prepareImage={prepareProductCover}
    hint="可拖入 1 张 JPG、PNG 或 WebP，最大 5 MB。" replaceLabel="更换封面" removeLabel="移除封面" />
}

const CoverField = withField(CoverInput)

export function ProductCoverField(props: ComponentProps<typeof CoverField>) {
  return <CoverField {...props} />
}
