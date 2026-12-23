import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button, Table } from '@douyinfe/semi-ui-19'
import type { ColumnProps } from '@douyinfe/semi-ui-19/lib/es/table'
import { ChevronDown, FolderTree } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '@/app/auth/authContext'
import { useDirectoryConfirmation } from '@/shared/directory/DirectoryConfirmation'
import { useDirectoryEditor } from '@/shared/directory/useDirectoryEditor'
import { DirectoryDate, DirectoryStatus } from '@/shared/directory/DirectoryCells'
import { DirectoryEmpty, DirectoryTable } from '@/shared/directory/DirectoryTable'
import { DirectoryFilterBar } from '@/shared/directory/DirectoryFilters'
import { DirectoryListActions } from '@/shared/directory/DirectoryListActions'
import { RowActions } from '@/shared/directory/DirectoryRowActions'
import { useTreeDirectoryList } from '@/shared/directory/useTreeDirectoryList'
import { DirectoryDetails } from '@/shared/directory/DirectoryDetails'
import { DirectorySortSelect } from '@/shared/directory/DirectorySortSelect'
import { readViewQuery, saveViewQuery, useDirectoryPreferences } from '@/shared/directory/directoryViewPreference'
import { useDirectoryWidth } from '@/shared/directory/useDirectoryWidth'
import { useRecordLocation } from '@/shared/directory/useRecordLocation'
import { categoryListKey, categoryTreeKey, deleteCategory, fetchCategories, fetchCategory, fetchCategoryTree, saveCategory } from './categoriesApi'
import { categoryConditions, categoryStatusLabels, rootParentLabel } from './categoryModel'
import type { CategoryRow, TreeScenario } from './categoryModel'
import { buildCategoryTree } from './categoryHierarchy'
import { CategoryEditor } from './CategoryEditor'
import { CategoryTree } from './CategoryTree'
import './categories.css'

const detailKey = [categoryListKey, 'detail']
const stackedTree = '(max-width: 1000px)'
const optionalColumns = { id: 'ID', code: '分类编码', parentName: '上级分类', sortOrder: '排序值', updatedAt: '更新时间' }
const sortOptions = [
  { value: 'name:asc', label: '分类名称升序' }, { value: 'name:desc', label: '分类名称降序' },
  { value: 'code:asc', label: '分类编码升序' }, { value: 'code:desc', label: '分类编码降序' },
  { value: 'sortOrder:asc', label: '排序值从小到大' }, { value: 'sortOrder:desc', label: '排序值从大到小' },
]

export function CategoriesPage() {
  const addRef = useRef<HTMLDivElement>(null)
  const treeTrigger = useRef<HTMLSpanElement>(null)
  const treeBody = useRef<HTMLDivElement>(null)
  const treeBodyId = useId()
  const scopeNameId = useId()
  const [treeOpen, setTreeOpen] = useState(false)
  const { can, user } = useAuth()
  const detail = useRecordLocation('category', addRef)
  const { sectionRef, width } = useDirectoryWidth()
  const compact = width > 0 && width < 860
  const preferences = useDirectoryPreferences('category', user?.id, optionalColumns)
  const treeScenario: TreeScenario = new URLSearchParams(useLocation().search).get('treeScenario') === 'error' ? 'error' : 'normal'
  // 与列表共享缓存前缀、独立查询键：refresh 会同时刷新列表与树；树的演示失败条件独立于列表 scenario
  const tree = useQuery({
    queryKey: categoryTreeKey(treeScenario),
    queryFn: ({ signal }) => fetchCategoryTree(treeScenario, signal),
    retry: false,
  })
  const categories = tree.data?.categories
  const { query, list, update, readCurrentQuery, refresh } = useTreeDirectoryList({
    key: categoryListKey, fetchList: fetchCategories, statuses: categoryStatusLabels, conditions: categoryConditions,
    nodes: categories, treeReady: tree.isSuccess, detailOpen: Boolean(detail.id),
  })
  const editor = useDirectoryEditor('分类', saveCategory, refresh, addRef)
  const confirmation = useDirectoryConfirmation(addRef)
  const treeNodes = useMemo(() => buildCategoryTree(categories ?? []), [categories])
  const allNodes = query.nodeId === categoryConditions.defaults.nodeId
  const scopeName = allNodes ? '全部分类' : categories?.find(({ id }) => id === query.nodeId)?.name ?? '所选分类'

  useEffect(() => {
    if (treeOpen && window.matchMedia(stackedTree).matches) {
      treeBody.current?.querySelector<HTMLElement>('[role="treeitem"][tabindex="0"]')?.focus()
    }
  }, [treeOpen])

  function closeStackedTree() {
    setTreeOpen(false)
    treeTrigger.current?.querySelector('button')?.focus({ preventScroll: true })
  }

  function selectNode(id: string) {
    update({ nodeId: id, page: 1 })
    if (treeOpen && window.matchMedia(stackedTree).matches) closeStackedTree()
  }

  const allColumns: ColumnProps<CategoryRow>[] = [
    { title: 'ID', dataIndex: 'id', width: 132, ellipsis: { showTitle: true } },
    { title: '分类名称', dataIndex: 'name', render: (name: string, row) => (
      <span className="directory-row-name">
        <Link {...detail.link(row.id, name)}>{name}</Link>
        {compact && !preferences.hidden.includes('code') ? <small>{row.code}</small> : null}
        {compact && width >= 420 && !preferences.hidden.includes('parentName') ? (
          <small>{row.parentName ?? rootParentLabel}</small>
        ) : null}
      </span>
    ) },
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
      title: '操作', key: 'actions', width: compact ? 105 : 126,
      render: (_value, category) => (
        <RowActions deleteInMenu name={category.name} disabled={list.isPlaceholderData}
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
  const columns = allColumns.filter(({ dataIndex, key }) => (
    !(key === 'actions' && !can('categories:update') && !can('categories:delete')) &&
    !(dataIndex && Object.hasOwn(optionalColumns, dataIndex) && (
      preferences.hidden.includes(dataIndex) || (compact && (dataIndex !== 'sortOrder' || width < 390))
    ))
  ))
  const filtered = Boolean(query.keyword || query.status !== 'all')
  const sort = <DirectorySortSelect entity="分类" query={query} options={sortOptions} size="default"
    onChange={(next) => update({ ...next, page: 1 })} />

  return (
    <div className="directory-standard-page">
      <h1 className="directory-standard-page__title">分类管理</h1>
      <div className="directory-split categories-layout">
        <section className="cat-tree-panel" aria-label="分类树面板">
          <div className="cat-tree-panel__header">
            <h2 className="cat-tree-panel__title">分类树</h2>
            <span className="cat-tree-panel__trigger" ref={treeTrigger}>
              <Button type="tertiary" theme="outline" aria-label="选择分类范围" aria-describedby={scopeNameId} aria-expanded={treeOpen}
                aria-controls={treeBodyId} disabled={!tree.isSuccess}
                icon={<FolderTree size={16} aria-hidden="true" />} onClick={() => treeOpen ? closeStackedTree() : setTreeOpen(true)}>
                <span className="cat-tree-panel__scope-name" id={scopeNameId}>{scopeName}</span><ChevronDown size={14} aria-hidden="true" />
              </Button>
            </span>
            {!allNodes ? <Button type="tertiary" size="small" theme="borderless" aria-label="清除分类范围"
              onClick={() => {
                selectNode(categoryConditions.defaults.nodeId)
                if (!window.matchMedia(stackedTree).matches) {
                  treeBody.current?.querySelector<HTMLElement>('[data-id="all"]')?.focus({ preventScroll: true })
                } else treeTrigger.current?.querySelector('button')?.focus({ preventScroll: true })
              }}>清除范围</Button> : null}
            {!allNodes ? <span className="cat-tree-panel__current" title={scopeName}>范围 · {scopeName}</span> : null}
          </div>
          {tree.isLoading ? <p role="status" className="cat-tree-panel__state">正在加载分类树…</p>
            : tree.isError ? (
              <div className="cat-tree-panel__state">
                <p role="alert">分类树加载失败。</p>
                <Button onClick={() => void tree.refetch()}>重试</Button>
              </div>
            ) : null}
          <div id={treeBodyId} ref={treeBody} className="cat-tree-panel__body" data-expanded={treeOpen}
            onKeyDown={(event) => {
              if (event.key === 'Escape' && treeOpen && window.matchMedia(stackedTree).matches) {
                event.preventDefault()
                closeStackedTree()
              }
            }}>
            {tree.isSuccess ? <CategoryTree tree={treeNodes} selectedId={query.nodeId} onSelect={selectNode} /> : null}
          </div>
        </section>
        <div className="categories-main">
          <DirectoryTable entity="分类" totalLabel="个分类" total={list.isError ? undefined : list.data?.total}
            sectionRef={sectionRef} sticky compactRows={preferences.compact}
            header={<DirectoryFilterBar entity="分类" keywordLabel="分类名称或编码" applied={query}
              statuses={categoryStatusLabels} showApplied onApply={(filters) => update({ ...filters, page: 1 })}
              tools={<DirectoryListActions entity="分类" addRef={addRef} sort={sort}
                viewSettings={user ? {
                  columns: optionalColumns,
                  preferences,
                  getCurrentQuery: () => saveViewQuery(readCurrentQuery()),
                  onApply: (view) => update(readViewQuery(view.query, categoryStatusLabels, categoryConditions)),
                } : undefined}
                onAdd={can('categories:create') ? editor.open : undefined} />} />}
            query={query} busy={list.isFetching} onPage={(page) => update({ page })}
            onPageSize={(pageSize) => update({ page: 1, pageSize })}>
            <Table className={compact ? 'directory-grid--narrow' : undefined} rowKey="id" size="small" columns={columns}
              dataSource={list.isError ? [] : (list.data?.rows ?? [])} pagination={false}
              empty={<DirectoryEmpty entity="分类" error={list.isError} loading={list.isPending}
                filtered={filtered || !allNodes}
                onClear={filtered ? () => update({ keyword: '', status: 'all', page: 1 }) : undefined}
                onRetry={() => void list.refetch()} />} />
          </DirectoryTable>
        </div>
      </div>
      <DirectoryDetails {...detail} entity="分类" queryKey={detailKey} fetch={fetchCategory}>
        {(row) => <>
          <div><dt>分类编码</dt><dd>{row.code}</dd></div>
          <div><dt>状态</dt><dd><DirectoryStatus active={row.status === 'active'}>{categoryStatusLabels[row.status]}</DirectoryStatus></dd></div>
          <div><dt>上级分类</dt><dd>{row.parentName ?? rootParentLabel}</dd></div>
          <div><dt>排序值</dt><dd>{row.sortOrder}</dd></div>
          <div><dt>更新时间</dt><dd><DirectoryDate value={row.updatedAt} /></dd></div>
          <div><dt>ID</dt><dd>{row.id}</dd></div>
        </>}
      </DirectoryDetails>
      <CategoryEditor category={editor.row} categories={categories ?? []} {...editor.editorProps} />
      {confirmation.dialog}
    </div>
  )
}
