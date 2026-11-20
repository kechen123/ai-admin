import { useEffect, useMemo, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button, Table } from '@douyinfe/semi-ui-19'
import type { ColumnProps } from '@douyinfe/semi-ui-19/lib/es/table'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../../app/authContext'
import { applyListQueryUpdate, readStringParam } from '../../app/demoList'
import { useDirectoryConfirmation } from '../directory/DirectoryConfirmation'
import { useDirectoryEditor } from '../directory/useDirectoryEditor'
import {
  DirectoryDate, DirectoryEmpty, DirectoryFilterBar, DirectoryHeader, DirectoryPage, DirectoryStatus,
  DirectoryTable, RowActions,
} from '../directory/DirectoryList'
import { normalizeDirectoryQuery, useDirectoryList } from '../directory/useDirectoryList'
import {
  categoryConditions, categoryStatusLabels, deleteCategory, fetchCategories, fetchCategoryTree,
  rootParentLabel, saveCategory,
} from './categoriesApi'
import type { CategoryRow, TreeScenario } from './categoriesApi'
import { buildCategoryTree } from './categoryHierarchy'
import { CategoryEditor } from './CategoryEditor'
import { CategoryTree } from './CategoryTree'
import './categories.css'

function CategoryDirectory() {
  const addRef = useRef<HTMLDivElement>(null)
  const { can } = useAuth()
  const [params, setParams] = useSearchParams()
  const treeScenario: TreeScenario = params.get('treeScenario') === 'error' ? 'error' : 'normal'
  // 与列表共享缓存前缀、独立查询键：refresh 会同时刷新列表与树；树的演示失败条件独立于列表 scenario
  const tree = useQuery({
    queryKey: ['demo-categories', 'tree', treeScenario],
    queryFn: ({ signal }) => fetchCategoryTree(treeScenario, signal),
    retry: false,
  })
  const categories = tree.data?.categories
  const idSet = useMemo(() => new Set(categories?.map((category) => category.id)), [categories])
  const nodeId = readStringParam(params, 'nodeId', 'all')
  const nodeInvalid = tree.isSuccess && nodeId !== 'all' && !idSet.has(nodeId)
  // nodeId 未确认或已确认无效期间挂起共享页码写回；URL 修正由下方单一决策路径一次写入
  const holdPageCorrection = nodeId !== 'all' && (!tree.isSuccess || !idSet.has(nodeId))
  // 树确认节点无效后，列表的有效条件切换为「全部分类」：回退请求进入列表查询状态
  //（复用加载 / 错误 / 重试 UI），replace 后同一查询条件命中缓存不重复发请求
  const conditionOverride = nodeInvalid ? { nodeId: 'all' } : undefined
  const { query, list, update, refresh } = useDirectoryList(
    'demo-categories', fetchCategories, categoryStatusLabels, categoryConditions,
    { holdPageCorrection, conditionOverride })
  const editor = useDirectoryEditor('分类', saveCategory, refresh, addRef)
  const confirmation = useDirectoryConfirmation(addRef)
  const treeNodes = useMemo(() => buildCategoryTree(categories ?? []), [categories])

  // 自动 URL 修正的单一决策与写入路径：回退查询（有效条件=全部分类）成功后一次 replace
  // 清理 nodeId 并按回退结果校正页码（保留对回退结果仍有效的页码），筛选、排序、每页条数、
  // 无关参数原样保留。守卫与请求共用 normalizeDirectoryQuery 归一化（非法 status 视为全部状态），
  // 请求期间筛选或导航变化时旧结果不改写新 URL；查询失败保留当前 URL，列表错误态可重试。
  const fixupKey = nodeInvalid
    ? JSON.stringify(normalizeDirectoryQuery(params, categoryStatusLabels, categoryConditions))
    : ''
  useEffect(() => {
    if (!nodeInvalid || !fixupKey || list.isPlaceholderData || !list.isSuccess || !list.data) return
    const resultPage = list.data.page
    setParams((current) => {
      const now = normalizeDirectoryQuery(current, categoryStatusLabels, categoryConditions)
      if (JSON.stringify(now) !== fixupKey) return current
      return applyListQueryUpdate(current, { nodeId: 'all', page: resultPage }, categoryConditions.defaults)
    }, { replace: true })
  }, [nodeInvalid, fixupKey, list.isPlaceholderData, list.isSuccess, list.data, setParams])

  const columns: ColumnProps<CategoryRow>[] = [
    { title: 'ID', dataIndex: 'id', width: 132, ellipsis: { showTitle: true } },
    { title: '分类名称', dataIndex: 'name', width: 112, ellipsis: { showTitle: true } },
    { title: '分类编码', dataIndex: 'code', width: 88, ellipsis: { showTitle: true } },
    {
      title: '上级分类', dataIndex: 'parentName', width: 108, ellipsis: { showTitle: true },
      render: (parentName: string | null) => (
        <span title={parentName ?? rootParentLabel}>{parentName ?? rootParentLabel}</span>
      ),
    },
    {
      title: '排序值', dataIndex: 'sortOrder', width: 76, align: 'right',
      render: (sortOrder: number) => <span className="directory-table__number">{sortOrder}</span>,
    },
    {
      title: '状态', dataIndex: 'status', width: 68,
      render: (status: CategoryRow['status']) =>
        <DirectoryStatus active={status === 'active'}>{categoryStatusLabels[status]}</DirectoryStatus>,
    },
    {
      title: '更新时间', dataIndex: 'updatedAt', width: 156,
      render: (value: string) => <DirectoryDate value={value} />,
    },
    {
      title: '操作', key: 'actions', width: 126,
      render: (_value, category) => (
        <RowActions name={category.name} disabled={list.isPlaceholderData}
          onEdit={can('categories:update') ? (button) => editor.open(button, category) : undefined}
          onDelete={can('categories:delete') ? (button) => confirmation.ask(button, {
            title: '删除分类', label: '删除', danger: true,
            description: `确定删除「${category.name}」吗？这会移除此条演示记录。`,
            run: async () => {
              await deleteCategory(category.id)
              await refresh()
              return '已删除分类'
            },
          }) : undefined} />
      ),
    },
  ]

  return (
    <>
      <div className="categories-layout">
        <section className="cat-tree-panel" aria-label="分类树面板">
          <h2 className="cat-tree-panel__title">分类树</h2>
          {tree.isLoading ? <p role="status" className="cat-tree-panel__state">正在加载分类树…</p>
            : tree.isError ? (
              <div className="cat-tree-panel__state">
                <p role="alert">分类树加载失败。</p>
                <Button onClick={() => void tree.refetch()}>重试</Button>
              </div>
            ) : (
              <CategoryTree tree={treeNodes} selectedId={query.nodeId}
                onSelect={(id) => update({ nodeId: id, page: 1 })} />
            )}
        </section>
        <div className="categories-main">
          <DirectoryHeader entity="分类" addRef={addRef}
            onAdd={can('categories:create') ? editor.open : undefined} />
          <DirectoryFilterBar entity="分类" keywordLabel="分类名称或编码" applied={query}
            statuses={categoryStatusLabels} onApply={(filters) => update({ ...filters, page: 1 })} />
          <DirectoryTable entity="分类" totalLabel="个分类" total={list.isError ? 0 : (list.data?.total ?? 0)}
            query={query} busy={list.isFetching} onPage={(page) => update({ page })}
            onPageSize={(pageSize) => update({ page: 1, pageSize })}>
            <Table className="categories-table__grid" rowKey="id" size="small" columns={columns}
              dataSource={list.isError ? [] : (list.data?.rows ?? [])} pagination={false}
              loading={list.isFetching} empty={<DirectoryEmpty entity="分类" error={list.isError}
                filtered={Boolean(query.keyword || query.status !== 'all' || query.nodeId !== 'all')}
                onRetry={() => void list.refetch()} />} />
          </DirectoryTable>
        </div>
      </div>
      <CategoryEditor category={editor.row} categories={categories ?? []} {...editor.editorProps} />
      {confirmation.dialog}
    </>
  )
}

export function CategoriesPage() {
  return <DirectoryPage entity="分类"><CategoryDirectory /></DirectoryPage>
}
