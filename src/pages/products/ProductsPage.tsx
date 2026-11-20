import { useRef, useState } from 'react'
import { Button, Table, Tag } from '@douyinfe/semi-ui-19'
import type { ColumnProps } from '@douyinfe/semi-ui-19/lib/es/table'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../../app/authContext'
import { useDirectoryConfirmation } from '../directory/DirectoryConfirmation'
import { useDirectoryEditor } from '../directory/useDirectoryEditor'
import {
  DirectoryDate, DirectoryEmpty, DirectoryFilterBar, DirectoryHeader, DirectoryPage, DirectoryStatus,
  DirectoryTable, RowActions,
} from '../directory/DirectoryList'
import { useDirectoryList } from '../directory/useDirectoryList'
import { ProductEditor } from './ProductEditor'
import {
  deleteProduct, fetchProducts, lowStockThreshold, productCategorySelect, productConditions,
  productStatusLabels, resetProducts, saveProduct, updateProductStatuses,
} from './productsApi'
import type { ManagedProduct, ProductFields } from './productsApi'
import './products.css'

const priceFormat = new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY' })

function StockCell({ stock }: { stock: number }) {
  const warning = stock === 0
    ? <Tag color="red">缺货</Tag>
    : stock < lowStockThreshold ? <Tag color="amber">低库存</Tag> : null

  return (
    <span className="products-table__stock directory-table__number">
      <span className="products-table__value" title={String(stock)}>{stock}</span>
      {warning}
    </span>
  )
}

function ProductDirectory() {
  const addRef = useRef<HTMLDivElement>(null)
  const { can } = useAuth()
  const { search } = useLocation()
  const [selection, setSelection] = useState<{ search: string; ids: string[] }>()
  if (selection && selection.search !== search) setSelection(undefined)
  const { query, list, update, refresh } = useDirectoryList('demo-products', fetchProducts, productStatusLabels, productConditions)
  const editor = useDirectoryEditor('商品', saveProduct, refresh, addRef)
  const confirmation = useDirectoryConfirmation(addRef)
  const rows = list.isError ? [] : (list.data?.rows ?? [])
  const selected = selection?.search === search && !list.isPlaceholderData
    ? selection.ids.filter((id) => rows.some((row) => row.id === id)) : []

  function confirmBatch(button: HTMLElement, status: ProductFields['status']) {
    const action = productStatusLabels[status]
    confirmation.ask(button, {
      title: `批量${action}商品`, label: `确认${action}`,
      description: `将当前页选中的 ${selected.length} 件商品设为${action}。`,
      run: async () => {
        const { count } = await updateProductStatuses(selected, status)
        setSelection(undefined)
        await refresh()
        return `已${action} ${count} 件商品`
      },
    })
  }

  const columns: ColumnProps<ManagedProduct>[] = [
    { title: '商品名称', dataIndex: 'name', ellipsis: { showTitle: true } },
    { title: 'SKU', dataIndex: 'sku', width: '12%', ellipsis: { showTitle: true } },
    { title: '分类', dataIndex: 'category', width: 100 },
    {
      title: '售价', dataIndex: 'price', width: 100, align: 'right',
      render: (price: number) => {
        const formatted = priceFormat.format(price)
        return <span className="products-table__value directory-table__number" title={formatted}>{formatted}</span>
      },
    },
    { title: '库存', dataIndex: 'stock', width: 110, render: (stock: number) => <StockCell stock={stock} /> },
    {
      title: '状态', dataIndex: 'status', width: 76,
      render: (status: ManagedProduct['status']) =>
        <DirectoryStatus active={status === 'listed'}>{productStatusLabels[status]}</DirectoryStatus>,
    },
    {
      title: '更新时间', dataIndex: 'updatedAt', width: 152,
      render: (value: string) => <DirectoryDate value={value} />,
    },
    {
      title: '操作', key: 'actions', width: 126,
      render: (_value, product) => (
        <RowActions name={product.name} disabled={list.isPlaceholderData}
          onEdit={can('products:update') ? (button) => editor.open(button, product) : undefined}
          onDelete={can('products:delete') ? (button) => confirmation.ask(button, {
            title: '删除商品', label: '删除', danger: true,
            description: `确定删除「${product.name}」吗？这会移除此条演示记录。`,
            run: async () => {
              await deleteProduct(product.id)
              setSelection(undefined)
              await refresh()
              return '已删除商品'
            },
          }) : undefined} />
      ),
    },
  ]

  return (
    <>
      <DirectoryHeader entity="商品" addRef={addRef}
        onAdd={can('products:create') ? editor.open : undefined}
        onReset={can('products:reset') ? (button) => confirmation.ask(button, {
          title: '恢复商品演示数据', label: '恢复', danger: true,
          description: '恢复后，当前浏览器中的商品演示数据将还原为初始记录。',
          run: async () => {
            await resetProducts()
            setSelection(undefined)
            await refresh()
            return '已恢复商品演示数据'
          },
        }) : undefined} />
      <DirectoryFilterBar entity="商品" keywordLabel="商品名称或 SKU" applied={query}
        statuses={productStatusLabels} select={productCategorySelect} onApply={(filters) => update({ ...filters, page: 1 })} />
      <DirectoryTable entity="商品" totalLabel="件商品" total={list.isError ? 0 : (list.data?.total ?? 0)}
        query={query} busy={list.isFetching} onPage={(page) => update({ page })}
        onPageSize={(pageSize) => update({ page: 1, pageSize })}
        toolbar={selected.length ? (
          <div className="directory-table__toolbar" role="group" aria-label="商品批量操作">
            <span role="status">已选 {selected.length} 件商品</span>
            <Button onClick={(event) => confirmBatch(event.currentTarget, 'listed')}>批量上架</Button>
            <Button type="tertiary" onClick={(event) => confirmBatch(event.currentTarget, 'unlisted')}>批量下架</Button>
            <Button type="tertiary" theme="borderless" onClick={() => setSelection(undefined)}>取消选择</Button>
          </div>
        ) : null}>
        <Table className="products-table__grid" rowKey="id" size="small" columns={columns}
          dataSource={rows} pagination={false} loading={list.isFetching}
          rowSelection={can('products:update') ? {
            width: 44,
            disabled: list.isPlaceholderData,
            selectedRowKeys: selected,
            getCheckboxProps: (product) => ({ 'aria-label': `选择 ${product.name}`, disabled: list.isPlaceholderData }),
            onChange: (ids = []) => setSelection({ search, ids: ids.map(String) }),
          } : undefined}
          empty={<DirectoryEmpty entity="商品" error={list.isError}
            filtered={Boolean(query.keyword || query.status !== 'all' || query.category !== 'all')}
            onRetry={() => void list.refetch()} />} />
      </DirectoryTable>
      <ProductEditor product={editor.row} {...editor.editorProps} />
      {confirmation.dialog}
    </>
  )
}

export function ProductsPage() {
  return <DirectoryPage entity="商品"><ProductDirectory /></DirectoryPage>
}
