import { Tag } from '@douyinfe/semi-ui-19'
import { DirectoryDetails } from '@/shared/directory/DirectoryDetails'
import type { DirectoryDetailsLocation } from '@/shared/directory/DirectoryDetails'
import { DirectoryDate, DirectoryStatus } from '@/shared/directory/DirectoryCells'
import { ImagePreviewTrigger } from '@/shared/images/ImagePreviewTrigger'
import { UploadImage } from '@/shared/uploads/UploadImage'
import { fetchProduct } from './productsApi'
import { productCategoryLabel, productChannelLabels, productDeliveryLabels, productDetailKey, productPrice, productStatusLabels } from './productModel'

export function ProductDetails(location: DirectoryDetailsLocation) {
  return (
    <DirectoryDetails {...location} entity="商品" queryKey={productDetailKey} fetch={fetchProduct}>
      {(product) => <>
        {product.coverImage ? <div className="product-detail__cover">
          <dt>商品封面</dt><dd className="image-upload__preview">
            <ImagePreviewTrigger image={{ src: product.coverImage, alt: `${product.name}封面` }}
              className="image-upload__preview-trigger">
              <UploadImage source={product.coverImage} alt={`${product.name}封面`} />
            </ImagePreviewTrigger>
          </dd>
        </div> : null}
        <div><dt>SKU</dt><dd>{product.sku}</dd></div>
        <div><dt>状态</dt><dd><DirectoryStatus active={product.status === 'listed'}>{productStatusLabels[product.status]}</DirectoryStatus></dd></div>
        <div><dt>分类</dt><dd>{product.categoryTrail?.length ? productCategoryLabel(product.categoryTrail) : product.category}</dd></div>
        <div><dt>库存</dt><dd className="directory-table__number">{product.stock}</dd></div>
        <div><dt>售价</dt><dd className="directory-table__number">{productPrice.format(product.price)}</dd></div>
        <div><dt>更新时间</dt><dd><DirectoryDate value={product.updatedAt} /></dd></div>
        <div><dt>预计补货日期</dt><dd>{product.restockDate || '未设置'}</dd></div>
        <div><dt>配送方式</dt><dd>{productDeliveryLabels[product.delivery ?? 'shipping']}</dd></div>
        <div><dt>销售渠道</dt><dd>{product.salesChannels?.map((value) => productChannelLabels[value]).join('、') || '未设置'}</dd></div>
        <div><dt>推荐展示</dt><dd>{product.featured ? '已开启' : '未开启'}</dd></div>
        {product.tags?.length ? <div className="product-detail__tags"><dt>商品标签</dt>
          <dd>{product.tags.map((tag) => <Tag key={tag}>{tag}</Tag>)}</dd>
        </div> : null}
        <div className="directory-detail__notes"><dt>备注</dt><dd>{product.notes || '无备注'}</dd></div>
      </>}
    </DirectoryDetails>
  )
}
