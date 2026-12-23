import { isCalendarDate } from '@/shared/lib/validation'
import { useMemo, useState } from 'react'
import { Button, Form } from '@douyinfe/semi-ui-19'
import type { CategoryNode } from '@/features/categories/categoryHierarchy'
import { DirectoryEditor, DirectoryFormSelect } from '@/shared/directory/DirectoryEditor'
import type { EditorStateProps } from '@/shared/directory/DirectoryEditor'
import { textRule } from '@/shared/directory/directoryValidation'
import { ProductCoverField } from './ProductCoverField'
import { productCategoryLabel, productChannelLabels, productDeliveryLabels, productStatusLabels, productTagLength, productTagLimit, validPrice, validProductTags, validStock } from './productModel'
import type { ManagedProduct, ProductFields } from './productModel'

const statusOptions = Object.entries(productStatusLabels).map(([value, label]) => ({ value, label }))
const channelOptions = Object.entries(productChannelLabels).map(([value, label]) => ({ value, label }))
const deliveryOptions = Object.entries(productDeliveryLabels).map(([value, label]) => ({ value, label }))

interface ProductCategoryOption {
  key: string
  value: string
  label: string
  path: string
  children?: ProductCategoryOption[]
}

function categoryOptions(nodes: readonly CategoryNode[], parentPath?: string): ProductCategoryOption[] {
  return nodes.map(({ id, name, children }) => {
    const path = parentPath ? `${parentPath} / ${name}` : name
    return { key: id, value: id, label: name, path, children: children.length ? categoryOptions(children, path) : undefined }
  })
}

function normalize(values: {
  name: string; sku: string; categoryId: string; price: string; stock: string | number; status: string; notes: string;
  coverImage: string; restockDate: string; delivery: string; salesChannels: string[]; featured: boolean; tags: string[]
}): ProductFields {
  return {
    name: values.name.trim(),
    sku: values.sku.trim(),
    categoryId: values.categoryId || undefined,
    price: Number(values.price),
    stock: Number(values.stock),
    status: values.status as ProductFields['status'],
    notes: (values.notes ?? '').trim(),
    coverImage: values.coverImage ?? '',
    restockDate: values.restockDate ?? '',
    delivery: values.delivery as ProductFields['delivery'],
    salesChannels: channelOptions.filter(({ value }) => values.salesChannels?.includes(value))
      .map(({ value }) => value as keyof typeof productChannelLabels),
    featured: values.featured,
    tags: values.tags ?? [],
  }
}

export function ProductEditor({ product, categories, categoryStatus, retryCategories, ...props }: EditorStateProps<ProductFields> & {
  product?: ManagedProduct
  categories: readonly CategoryNode[]
  categoryStatus: 'loading' | 'error' | 'ready' | 'unavailable'
  retryCategories: () => void
}) {
  const [processingImage, setProcessingImage] = useState(false)
  const options = useMemo(() => categoryOptions(categories), [categories])
  const categoryReady = categoryStatus === 'ready' && options.length > 0
  const previousCategory = product?.categoryTrail?.length ? productCategoryLabel(product.categoryTrail) : product?.category
  const categoryPlaceholder = previousCategory || (categoryStatus === 'loading' ? '正在加载商品分类…' : '请选择商品分类')
  const categoryHelp = categoryStatus === 'error' ? (
    <span role="alert">商品分类加载失败。<Button size="small" theme="borderless" onClick={retryCategories}>重试</Button></span>
  ) : categoryStatus === 'unavailable' ? '当前账号没有查看分类的权限。'
    : categoryStatus === 'ready' && !options.length ? '分类管理中暂无分类。' : undefined
  const initial = {
    name: product?.name ?? '', sku: product?.sku ?? '', categoryId: product?.categoryId ?? '',
    price: product ? String(product.price) : '', stock: product?.stock ?? '', status: product?.status ?? 'unlisted',
    notes: product?.notes ?? '', coverImage: product?.coverImage ?? '', restockDate: product?.restockDate ?? '',
    delivery: product?.delivery ?? 'shipping', salesChannels: product?.salesChannels ?? [], featured: product?.featured ?? false,
    tags: product?.tags ?? [],
  }

  return (
    <DirectoryEditor {...props} initial={initial} normalize={normalize} width="min(640px, 100vw)"
      inputPending={processingImage || (!props.editing && !categoryReady)}>
      <div className="products-editor">
        <fieldset className="products-editor__section">
          <legend>商品资料</legend>
          <Form.Input field="name" label="商品名称" placeholder="请输入商品名称"
            rules={[{ ...textRule('商品名称须为 2–80 个字符。', (value) => value.length >= 2 && value.length <= 80), required: true }]} />
          <div className="products-editor__pair">
            <Form.Input field="sku" label="SKU" placeholder="请输入 SKU"
              rules={[{ ...textRule('请输入 SKU。', Boolean), required: true }]} />
            <Form.TreeSelect field="categoryId" label={{ text: '分类', required: true }} placeholder={categoryPlaceholder}
              treeData={options} filterTreeNode searchPlaceholder="搜索分类" disabled={!categoryReady}
              extraText={categoryHelp} treeNodeLabelProp="path"
              rules={[{ required: !props.editing, message: '请选择分类' }]} />
          </div>
          <ProductCoverField field="coverImage" label="商品封面" onPendingChange={setProcessingImage} />
          <Form.TagInput field="tags" label="商品标签" placeholder="输入标签后按 Enter" aria-label="商品标签"
            max={productTagLimit} maxLength={productTagLength} addOnBlur allowDuplicates={false} showClear
            rules={[{ validator: (_rule: unknown, value: unknown) => validProductTags(value), message: '最多 6 个标签，每个 1–16 个字符。' }]} />
        </fieldset>
        <fieldset className="products-editor__section">
          <legend>售价与库存</legend>
          <div className="products-editor__pair">
            <Form.Input field="price" label="售价（元）" inputMode="decimal" placeholder="0.00"
              rules={[{ ...textRule('请输入非负售价，最多保留两位小数。', validPrice), required: true }]} />
            <Form.InputNumber field="stock" label="库存" inputMode="numeric" placeholder="0" step={1}
              rules={[{ ...textRule('请输入非负整数库存。', validStock), required: true }]} />
            <Form.DatePicker field="restockDate" label="预计补货日期" format="yyyy-MM-dd" placeholder="选择预计补货日期" showClear
              onChangeWithDateFirst={false} aria-label="预计补货日期"
              rules={[textRule('请选择有效的预计补货日期。', (value) => !value || isCalendarDate(value))]} />
          </div>
        </fieldset>
        <fieldset className="products-editor__section">
          <legend>销售设置</legend>
          <div className="products-editor__pair">
            <DirectoryFormSelect field="status" label="上下架状态" optionList={statusOptions}
              rules={[{ required: true, message: '请选择上下架状态' }]} />
            <Form.RadioGroup field="delivery" label="配送方式" options={deliveryOptions} />
          </div>
          <Form.CheckboxGroup field="salesChannels" label="销售渠道" options={channelOptions} />
          <Form.Switch field="featured" label="推荐展示" aria-label="推荐展示" />
        </fieldset>
        <Form.TextArea field="notes" label="备注" placeholder="填写商品说明或内部备注" rows={3} />
      </div>
    </DirectoryEditor>
  )
}
