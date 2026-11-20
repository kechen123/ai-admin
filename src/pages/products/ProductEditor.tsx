import { Form } from '@douyinfe/semi-ui-19'
import { DirectoryEditor, DirectoryFormSelect } from '../directory/DirectoryEditor'
import type { EditorStateProps } from '../directory/DirectoryEditor'
import { textRule } from '../directory/directoryValidation'
import { productCategories, productStatusLabels, validPrice, validStock } from './productsApi'
import type { ManagedProduct, ProductFields } from './productsApi'

const categoryOptions = productCategories.map((value) => ({ value, label: value }))
const statusOptions = Object.entries(productStatusLabels).map(([value, label]) => ({ value, label }))

function normalize(values: {
  name: string; sku: string; category: string; price: string; stock: string; status: string; notes: string
}): ProductFields {
  return {
    name: values.name.trim(),
    sku: values.sku.trim(),
    category: values.category as ProductFields['category'],
    price: Number(values.price),
    stock: Number(values.stock),
    status: values.status as ProductFields['status'],
    notes: (values.notes ?? '').trim(),
  }
}

export function ProductEditor({ product, ...props }: EditorStateProps<ProductFields> & {
  product?: ManagedProduct
}) {
  const initial = product
    ? { name: product.name, sku: product.sku, category: product.category, price: String(product.price),
        stock: String(product.stock), status: product.status, notes: product.notes }
    : { name: '', sku: '', category: '', price: '', stock: '', status: 'unlisted', notes: '' }

  return (
    <DirectoryEditor {...props} initial={initial} normalize={normalize}>
      <Form.Input field="name" label="商品名称" placeholder="请输入商品名称"
        rules={[{ ...textRule('商品名称须为 2–80 个字符。', (value) => value.length >= 2 && value.length <= 80), required: true }]} />
      <Form.Input field="sku" label="SKU" placeholder="请输入 SKU"
        rules={[{ ...textRule('请输入 SKU。', Boolean), required: true }]} />
      <DirectoryFormSelect field="category" label="分类" placeholder="请选择分类" optionList={categoryOptions}
        rules={[{ required: true, message: '请选择分类' }]} />
      <div className="products-editor__numbers">
        <Form.Input field="price" label="售价（元）" inputMode="decimal" placeholder="0.00"
          rules={[{ ...textRule('请输入非负售价，最多保留两位小数。', validPrice), required: true }]} />
        <Form.Input field="stock" label="库存" inputMode="numeric" placeholder="0"
          rules={[{ ...textRule('请输入非负整数库存。', validStock), required: true }]} />
      </div>
      <DirectoryFormSelect field="status" label="上下架状态" optionList={statusOptions}
        rules={[{ required: true, message: '请选择上下架状态' }]} />
      <Form.TextArea field="notes" label="备注" placeholder="选填" rows={3} />
    </DirectoryEditor>
  )
}
