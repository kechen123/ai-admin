import { useMemo, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button, Table } from '@douyinfe/semi-ui-19'
import type { ColumnProps } from '@douyinfe/semi-ui-19/lib/es/table'
import { DirectoryViewSettings } from '@/shared/directory/DirectoryViewSettings'
import { readViewQuery, saveViewQuery } from '@/shared/directory/directoryViewPreference'
import { useDirectoryColumnView } from '@/shared/directory/useDirectoryColumnView'
import { DirectorySortSelect } from '@/shared/directory/DirectorySortSelect'
import { useAuth } from '@/app/auth/authContext'
import { buildTree } from '@/shared/lib/hierarchy'
import { useDirectoryConfirmation } from '@/shared/directory/DirectoryConfirmation'
import { useDirectoryEditor } from '@/shared/directory/useDirectoryEditor'
import { DirectoryDate, DirectoryStatus } from '@/shared/directory/DirectoryCells'
import { DirectoryEmpty, DirectoryTable } from '@/shared/directory/DirectoryTable'
import { DirectoryFilterBar } from '@/shared/directory/DirectoryFilters'
import { DirectoryHeader } from '@/shared/directory/DirectoryHeader'
import { RowActions } from '@/shared/directory/DirectoryRowActions'
import { useTreeDirectoryList } from '@/shared/directory/useTreeDirectoryList'
import { DepartmentEditor } from './DepartmentEditor'
import { DepartmentTree } from './DepartmentTree'
import { deleteDepartment, fetchDepartments, fetchDepartmentTree, saveDepartment, updateDepartmentStatus } from './departmentsApi'
import { departmentConditions, departmentStatusLabels, rootParentLabel } from './departmentModel'
import type { DepartmentRow } from './departmentModel'
import './departments.css'

const listKey = 'demo-departments'
const optionalColumns = { code: '部门编码', parentName: '上级部门', leader: '负责人', contact: '联系方式', sortOrder: '排序值', updatedAt: '更新时间' }
const sortOptions = [
  { value: 'name:asc', label: '部门名称升序' },
  { value: 'name:desc', label: '部门名称降序' },
  { value: 'sortOrder:asc', label: '排序值从小到大' },
  { value: 'sortOrder:desc', label: '排序值从大到小' },
]

export function DepartmentsPage() {
  const addRef = useRef<HTMLDivElement>(null)
  const { can, user } = useAuth()
  // 与列表共享缓存前缀、独立查询键：refresh 会同时刷新列表与树
  const tree = useQuery({
    queryKey: [listKey, 'tree'],
    queryFn: ({ signal }) => fetchDepartmentTree(signal),
    retry: false,
  })
  const departments = tree.data?.departments
  const { query, list, update, readCurrentQuery, refresh } = useTreeDirectoryList({
    key: listKey, fetchList: fetchDepartments, statuses: departmentStatusLabels, conditions: departmentConditions,
    nodes: departments, treeReady: tree.isSuccess,
  })
  const editor = useDirectoryEditor('部门', saveDepartment, refresh, addRef)
  const confirmation = useDirectoryConfirmation(addRef)
  const treeNodes = useMemo(() => buildTree(departments ?? []), [departments])

  function toggleStatus(button: HTMLElement, department: DepartmentRow) {
    const disabling = department.status === 'active'
    confirmation.ask(button, {
      title: `${disabling ? '停用' : '启用'}部门「${department.name}」`,
      label: disabling ? '停用' : '启用',
      danger: disabling,
      description: disabling
        ? '停用后不能新增用户分配到该部门；既有用户关联保留。'
        : '启用后，该部门可重新用于用户分配。',
      run: async () => {
        await updateDepartmentStatus(department.id, disabling ? 'inactive' : 'active')
        await refresh()
        return disabling ? '已停用部门' : '已启用部门'
      },
    })
  }

  const tableView = useDirectoryColumnView('department', user?.id, optionalColumns)
  const allColumns: ColumnProps<DepartmentRow>[] = [
    { title: '部门名称', dataIndex: 'name', width: 120, ellipsis: { showTitle: true } },
    { title: '部门编码', dataIndex: 'code', width: 110, ellipsis: { showTitle: true } },
    {
      title: '上级部门', dataIndex: 'parentName', width: 110, ellipsis: { showTitle: true },
      render: (parentName: string | null) => (
        <span title={parentName ?? rootParentLabel}>{parentName ?? rootParentLabel}</span>
      ),
    },
    { title: '负责人', dataIndex: 'leader', width: 90, ellipsis: { showTitle: true },
      render: (leader: string) => <span title={leader || '—'}>{leader || '—'}</span> },
    { title: '联系方式', dataIndex: 'contact', width: 130, ellipsis: { showTitle: true },
      render: (contact: string) => <span title={contact || '—'}>{contact || '—'}</span> },
    {
      title: '排序值', dataIndex: 'sortOrder', width: 76, align: 'right',
      render: (sortOrder: number) => <span className="directory-table__number">{sortOrder}</span>,
    },
    {
      title: '状态', dataIndex: 'status', width: 76,
      render: (status: DepartmentRow['status']) =>
        <DirectoryStatus active={status === 'active'}>{departmentStatusLabels[status]}</DirectoryStatus>,
    },
    {
      title: '更新时间', dataIndex: 'updatedAt', width: 156,
      render: (value: string) => <DirectoryDate value={value} />,
    },
    {
      title: '操作', key: 'actions', width: 226,
      render: (_value, department) => (
        <RowActions name={department.name} disabled={list.isPlaceholderData}
          extra={(
            can('departments:update') ? (
              <Button theme="borderless" type={department.status === 'active' ? 'danger' : 'tertiary'}
                aria-label={`${department.status === 'active' ? '停用' : '启用'} ${department.name}`}
                disabled={list.isPlaceholderData}
                onClick={(event) => toggleStatus(event.currentTarget, department)}>
                {department.status === 'active' ? '停用' : '启用'}
              </Button>
            ) : null
          )}
          onEdit={can('departments:update') ? (button) => editor.open(button, department) : undefined}
          onDelete={can('departments:delete') ? (button) => confirmation.ask(button, {
            title: '删除部门', label: '删除', danger: true,
            description: `确定删除「${department.name}」吗？存在子部门或用户关联时将无法删除。`,
            run: async () => {
              await deleteDepartment(department.id)
              await refresh()
              return '已删除部门'
            },
          }) : undefined} />
      ),
    },
  ]
  const { columns, sticky } = tableView.fitColumns(allColumns)
  const filtered = Boolean(query.keyword || query.status !== 'all')

  return (
    <>
      <DirectoryHeader entity="部门" addRef={addRef}
        tools={user ? <DirectoryViewSettings entity="部门" columns={optionalColumns} preferences={tableView.preferences}
          getCurrentQuery={() => saveViewQuery(readCurrentQuery())}
          onApply={(view) => update(readViewQuery(view.query, departmentStatusLabels, departmentConditions))} /> : null}
        onAdd={can('departments:create') ? editor.open : undefined} />
      <div className="directory-split">
        <section className="dept-tree-panel" aria-label="部门树面板">
          <h2 className="dept-tree-panel__title">部门树</h2>
          {tree.isLoading ? <p role="status" className="dept-tree-panel__state">正在加载部门树…</p>
            : tree.isError ? (
              <div className="dept-tree-panel__state">
                <p role="alert">部门树加载失败。</p>
                <Button onClick={() => void tree.refetch()}>重试</Button>
              </div>
            ) : (
              <DepartmentTree tree={treeNodes} selectedId={query.nodeId}
                onSelect={(id) => update({ nodeId: id, page: 1 })} />
            )}
        </section>
        <div className="departments-main">
          <DirectoryFilterBar entity="部门" keywordLabel="部门名称或编码" applied={query} showApplied
            statuses={departmentStatusLabels} onApply={(filters) => update({ ...filters, page: 1 })} />
          <DirectoryTable entity="部门" totalLabel="个部门" total={list.isError ? undefined : list.data?.total}
            sectionRef={tableView.sectionRef} sticky={sticky} compactRows={tableView.preferences.compact}
            toolbar={<DirectorySortSelect entity="部门" query={query} options={sortOptions}
              onChange={(sort) => update({ ...sort, page: 1 })} />}
            query={query} busy={list.isFetching} onPage={(page) => update({ page })}
            onPageSize={(pageSize) => update({ page: 1, pageSize })}>
            <Table className={tableView.narrow ? 'directory-grid--narrow' : undefined} rowKey="id" size="small" columns={columns}
              dataSource={list.isError ? [] : (list.data?.rows ?? [])} pagination={false}
              empty={<DirectoryEmpty entity="部门" error={list.isError} loading={list.isPending}
                filtered={filtered || query.nodeId !== 'all'}
                onClear={filtered ? () => update({ keyword: '', status: 'all', page: 1 }) : undefined}
                onRetry={() => void list.refetch()} />} />
          </DirectoryTable>
        </div>
      </div>
      <DepartmentEditor department={editor.row} departments={departments ?? []} {...editor.editorProps} />
      {confirmation.dialog}
    </>
  )
}
