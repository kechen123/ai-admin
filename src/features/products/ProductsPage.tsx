import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Table, Tag } from '@douyinfe/semi-ui-19'
import type { ColumnProps } from '@douyinfe/semi-ui-19/lib/es/table'
import { ImageIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ApiError } from '@/shared/http/ApiError'
import { useAuth } from '@/app/auth/authContext'
import { categoryTreeKey, fetchCategoryTree } from '@/features/categories/categoriesApi'
import { buildCategoryTree } from '@/features/categories/categoryHierarchy'
import { useDirectoryConfirmation } from '@/shared/directory/DirectoryConfirmation'
import { useDirectoryEditor } from '@/shared/directory/useDirectoryEditor'
import { DirectoryDate, DirectoryStatus } from '@/shared/directory/DirectoryCells'
import { DirectoryEmpty, DirectoryTable } from '@/shared/directory/DirectoryTable'
import { DirectoryFilterBar } from '@/shared/directory/DirectoryFilters'
import { RowActions } from '@/shared/directory/DirectoryRowActions'
import { DirectoryListActions } from '@/shared/directory/DirectoryListActions'
import { useDirectoryList } from '@/shared/directory/useDirectoryList'
import { ImagePreviewTrigger } from '@/shared/images/ImagePreviewTrigger'
import { ProductEditor } from './ProductEditor'
import { ProductDetails } from './ProductDetails'
import { DirectorySortSelect } from '@/shared/directory/DirectorySortSelect'
import { useDirectoryWidth } from '@/shared/directory/useDirectoryWidth'
import { useRecordLocation } from '@/shared/directory/useRecordLocation'
import { readViewQuery, saveViewQuery, useDirectoryPreferences } from '@/shared/directory/directoryViewPreference'
import { deleteProduct, fetchProducts, resetProducts, saveProduct, updateProductStatuses } from './productsApi'
import { createProductCategorySelect, lowStockThreshold, matchesProductFilters, productCategoryLabel, productConditions, productDetailKey, productPrice, productStatusLabels } from './productModel'
import type { ManagedProduct, ProductFields } from './productModel'
import './products.css'

const defaultFilters = { keyword: '', status: 'all', category: 'all' }
const optionalProductColumns = { sku: 'SKU', category: '分类', price: '售价', stock: '库存', updatedAt: '更新时间' }
const sortOptions = [
  { value: 'stock:asc', label: '库存从低到高' }, { value: 'stock:desc', label: '库存从高到低' },
  { value: 'price:asc', label: '售价从低到高' }, { value: 'price:desc', label: '售价从高到低' },
  { value: 'name:asc', label: '商品名称升序' }, { value: 'name:desc', label: '商品名称降序' },
  { value: 'sku:asc', label: 'SKU 升序' }, { value: 'sku:desc', label: 'SKU 降序' },
  { value: 'category:asc', label: '分类升序' }, { value: 'category:desc', label: '分类降序' },
  { value: 'status:asc', label: '先看已上架' }, { value: 'status:desc', label: '先看已下架' },
]

function ProductThumbnail({ source, name }: { source?: string; name: string }) {
  const [failed, setFailed] = useState<string>()
  if (source && source !== failed) {
    return (
      <ImagePreviewTrigger image={{ src: source, alt: `${name}封面` }} className="products-table__thumbnail">
        <img src={source} alt="" loading="lazy" width="40" height="40" onError={() => setFailed(source)} />
      </ImagePreviewTrigger>
    )
  }
  return (
    <span className="products-table__thumbnail" aria-hidden="true">
      <ImageIcon size={18} />
    </span>
  )
}

// 桌面表格按字段最小宽度和剩余空间权重排版。隐藏列后只在可见数据列间重新分配。
const productWidths = {
  name: [202, 26], category: [100, 15], price: [94, 12],
  stock: [120, 16], status: [66, 12], updatedAt: [146, 19],
} as const

function StockCell({ stock }: { stock: number }) {
  const warning = stock === 0
    ? <Tag color="red">缺货</Tag>
    : stock < lowStockThreshold ? <Tag color="amber">低库存</Tag> : null

  return (
    <span className="products-table__stock directory-table__number">
      <span className="products-table__value" title={String(stock)}>{stock}</span>
      <span className="products-table__stock-state">{warning}</span>
    </span>
  )
}

export function ProductsPage() {
  const addRef = useRef<HTMLDivElement>(null)
  const { sectionRef, width: tableWidth } = useDirectoryWidth()
  const { can, user } = useAuth()
  const preferences = useDirectoryPreferences('product', user?.id, optionalProductColumns)
  const { hidden } = preferences
  const detail = useRecordLocation('product', addRef)
  const client = useQueryClient()
  const canViewCategories = can('categories:view')
  const categoryQuery = useQuery({
    queryKey: categoryTreeKey('normal'),
    queryFn: ({ signal }) => fetchCategoryTree('normal', signal),
    enabled: canViewCategories,
    retry: false,
  })
  const categoryData = canViewCategories ? categoryQuery.data?.categories : undefined
  const categoryTree = useMemo(() => buildCategoryTree(categoryData ?? []), [categoryData])
  const categorySelect = useMemo(() => createProductCategorySelect(categoryTree), [categoryTree])
  const categoryStatus = !canViewCategories ? 'unavailable' : categoryData ? 'ready' : categoryQuery.isError ? 'error' : 'loading'
  const [highlight, setHighlight] = useState<string>()
  const [selection, setSelection] = useState<{ queryKey: string; ids: string[] }>()
  const { query, list, update, readCurrentQuery, refresh } = useDirectoryList('demo-products', fetchProducts, productStatusLabels, productConditions,
    { holdPageCorrection: Boolean(detail.id) })
  const queryKey = JSON.stringify(query)
  if (selection && selection.queryKey !== queryKey) setSelection(undefined)
  const compact = tableWidth > 0 && tableWidth < 920
  const showStock = !compact || tableWidth >= 480
  const filtered = Boolean(query.keyword || query.status !== 'all' || query.category !== 'all')
  const canEdit = can('products:update')
  const canDelete = can('products:delete')
  const updateData = async () => {
    await Promise.all([refresh(), client.invalidateQueries({ queryKey: productDetailKey })])
  }
  const editor = useDirectoryEditor('商品', saveProduct, updateData, addRef, (product, editing) => {
    client.setQueryData([...productDetailKey, product.id], product)
    const matches = matchesProductFilters(product, query)
    setHighlight(matches ? product.id : undefined)
    const saved = editing ? `已保存「${product.name}」` : `已新增「${product.name}」`
    if (matches) return saved
    if (!editing) return `${saved}，该商品不在当前筛选结果中。`
    return product.status !== query.status && query.status !== 'all'
      ? `已保存并${productStatusLabels[product.status]}「${product.name}」，该商品已移出当前筛选结果。`
      : `${saved}，该商品已移出当前筛选结果。`
  })
  const confirmation = useDirectoryConfirmation(addRef)
  const rows = list.isError ? [] : (list.data?.rows ?? [])
  const selected = selection?.queryKey === queryKey && !list.isPlaceholderData
    ? selection.ids.filter((id) => rows.some((row) => row.id === id)) : []

  useEffect(() => {
    if (!highlight) return
    const timer = window.setTimeout(() => setHighlight(undefined), 2200)
    return () => window.clearTimeout(timer)
  }, [highlight])

  function confirmBatch(button: HTMLElement, status: ProductFields['status']) {
    const action = productStatusLabels[status]
    confirmation.ask(button, {
      title: `批量${action}商品`, label: `确认${action}`,
      description: `将当前页选中的 ${selected.length} 件商品设为${action}。`,
      run: async () => {
        const { count } = await updateProductStatuses(selected, status).catch((error: unknown) => {
          if (error instanceof ApiError && error.status === 409) {
            void refresh()
            throw new Error(`${error.message} 成功 0 件，未完成 ${selected.length} 件。请关闭后重新选择。`)
          }
          if (!(error instanceof ApiError)) throw new Error('暂时无法确认操作结果。请关闭后刷新列表核对。')
          throw error
        })
        setSelection(undefined)
        await updateData()
        return `已${action} ${count} 件商品`
      },
    })
  }

  function confirmReset(button: HTMLElement) {
    confirmation.ask(button, {
      title: '恢复商品演示数据', label: '恢复', danger: true,
      description: '恢复后，当前浏览器中的商品演示数据将还原为初始记录。',
      run: async () => {
        await resetProducts()
        setSelection(undefined)
        await updateData()
        return '已恢复商品演示数据'
      },
    })
  }

  const actionWidth = compact ? 108 : 144
  const selectionWidth = compact ? 36 : 48
  const available = tableWidth - (canEdit ? selectionWidth : 0) - (canEdit || canDelete ? actionWidth : 0)
  const visible = Object.entries(productWidths).filter(([key]) => !hidden.includes(key))
  const extra = Math.max(0, available - visible.reduce((sum, [, [min]]) => sum + min, 0))
  const weight = visible.reduce((sum, [, [, share]]) => sum + share, 0)
  function columnWidth(key: keyof typeof productWidths) {
    const [min, share] = productWidths[key]
    return min + Math.floor(extra * share / weight)
  }

  const columns: ColumnProps<ManagedProduct>[] = [
    { title: '商品名称', dataIndex: 'name', render: (name: string, product: ManagedProduct) => (
      <div className="products-table__identity">
        {!compact ? <ProductThumbnail source={product.coverImage} name={name} /> : null}
        <div className="products-table__name">
          <Link {...detail.link(product.id, name)} title={name}>{name}</Link>
          {hidden.includes('sku') ? null : <span title={product.sku}>{product.sku}</span>}
        </div>
      </div>
    ) },
    ...(!compact ? [
      { title: '分类', dataIndex: 'category', width: columnWidth('category'), render: (name: string, product: ManagedProduct) => (
        <span className="products-table__value" title={product.categoryTrail?.length ? productCategoryLabel(product.categoryTrail) : name}>
          {product.categoryTrail?.at(-1)?.name ?? name}
        </span>
      ) },
      {
        title: '售价', dataIndex: 'price', width: columnWidth('price'), align: 'right',
        render: (price: number) => {
          const formatted = productPrice.format(price)
          return <span className="products-table__value directory-table__number" title={formatted}>{formatted}</span>
        },
      },
    ] satisfies ColumnProps<ManagedProduct>[] : []),
    ...(showStock ? [{ title: <span className="products-table__stock-heading">库存</span>, dataIndex: 'stock', width: compact ? 120 : columnWidth('stock'), align: 'right' as const,
      render: (stock: number) => <StockCell stock={stock} /> }] : []),
    {
      title: '状态', dataIndex: 'status', width: compact ? 62 : columnWidth('status'),
      render: (status: ManagedProduct['status']) =>
        <DirectoryStatus active={status === 'listed'}>{productStatusLabels[status]}</DirectoryStatus>,
    },
    ...(!compact ? [{ title: '更新时间', dataIndex: 'updatedAt', width: columnWidth('updatedAt'),
      render: (value: string) => <DirectoryDate value={value} /> }] : []),
    ...(canEdit || canDelete ? [{
      title: '操作', key: 'actions', width: actionWidth,
      render: (_value, product) => (
        <RowActions deleteInMenu name={product.name} disabled={list.isPlaceholderData}
          onEdit={canEdit ? (button) => editor.open(button, product) : undefined}
          onDelete={canDelete ? (button) => confirmation.ask(button, {
            title: '删除商品', label: '删除', danger: true,
            description: `确定删除「${product.name}」吗？这会移除此条演示记录。`,
            run: async () => {
              await deleteProduct(product.id)
              setSelection(undefined)
              await updateData()
              return '已删除商品'
            },
          }) : undefined} />
      ),
    }] satisfies ColumnProps<ManagedProduct>[] : []),
  ].filter((column: ColumnProps<ManagedProduct>) => !hidden.includes(column.dataIndex ?? ''))

  const sort = <DirectorySortSelect entity="商品" query={query} options={sortOptions} size="default"
    onChange={(next) => update({ ...next, page: 1 })} />
  return (
    <div className="directory-standard-page products-page">
      <h1 className="directory-standard-page__title">商品管理</h1>
      <DirectoryTable entity="商品" totalLabel="件商品" total={list.isError ? undefined : list.data?.total}
        sectionRef={sectionRef} sticky compactRows={preferences.compact}
        query={query} busy={list.isFetching} onPage={(page) => update({ page })}
        onPageSize={(pageSize) => update({ page: 1, pageSize })}
        batchActions={selected.length ? <div className="products-toolbar__batch" role="group" aria-label="商品批量操作">
            <span role="status">已选 {selected.length} 件</span>
            <Button aria-label="批量上架" onClick={(event) => confirmBatch(event.currentTarget, 'listed')}>上架</Button>
            <Button aria-label="批量下架" type="tertiary" onClick={(event) => confirmBatch(event.currentTarget, 'unlisted')}>下架</Button>
            <Button type="tertiary" theme="borderless" onClick={() => {
              sectionRef.current?.querySelector<HTMLInputElement>('tbody input[type="checkbox"]:checked')?.focus({ preventScroll: true })
              setSelection(undefined)
            }}>取消选择</Button>
          </div> : undefined}
        header={<DirectoryFilterBar entity="商品" keywordLabel="商品名称或 SKU" applied={query} showApplied
          statuses={productStatusLabels} select={categorySelect} onApply={(filters) => update({ ...filters, page: 1 })}
          tools={<DirectoryListActions entity="商品" sort={sort} addRef={addRef}
            viewSettings={user ? {
              columns: optionalProductColumns,
              preferences,
              getCurrentQuery: () => saveViewQuery(readCurrentQuery()),
              onApply: (view) => update(readViewQuery(view.query, productStatusLabels, productConditions)),
            } : undefined}
            onAdd={can('products:create') ? editor.open : undefined}
            onReset={can('products:reset') ? confirmReset : undefined} />} />}>
        <Table className={compact ? 'products-table__grid products-table__grid--compact' : 'products-table__grid'}
          rowKey="id" size="small" columns={columns} dataSource={rows} pagination={false}
          rowClassName={(product: ManagedProduct) => product.id === highlight && !list.isPlaceholderData ? 'products-table__row--saved' : ''}
          rowSelection={canEdit ? {
            width: selectionWidth,
            disabled: list.isPlaceholderData,
            selectedRowKeys: selected,
            getCheckboxProps: (product) => ({ 'aria-label': `选择 ${product.name}`, disabled: list.isPlaceholderData }),
            onChange: (ids = []) => setSelection({ queryKey, ids: ids.map(String) }),
          } : undefined}
          empty={<DirectoryEmpty entity="商品" error={list.isError} loading={list.isPending}
            filtered={filtered} onClear={() => update({ ...defaultFilters, page: 1 })}
            onRetry={() => void list.refetch()} />} />
      </DirectoryTable>
      <ProductDetails {...detail} />
      <ProductEditor product={editor.row} categories={categoryTree} categoryStatus={categoryStatus}
        retryCategories={() => void categoryQuery.refetch()} {...editor.editorProps} />
      {confirmation.dialog}
    </div>
  )
}
