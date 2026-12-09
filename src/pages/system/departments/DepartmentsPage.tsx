import { useEffect, useMemo, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button, Table } from '@douyinfe/semi-ui-19'
import type { ColumnProps } from '@douyinfe/semi-ui-19/lib/es/table'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../../../app/authContext'
import { buildTree } from '../../../app/hierarchy'
import { applyListQueryUpdate, readStringParam } from '../../../app/demoList'
import { useDirectoryConfirmation } from '../../directory/DirectoryConfirmation'
import { useDirectoryEditor } from '../../directory/useDirectoryEditor'
import {
  DirectoryDate, DirectoryEmpty, DirectoryFilterBar, DirectoryHeader, DirectoryPage, DirectoryStatus,
  DirectoryTable, RowActions,
} from '../../directory/DirectoryList'
import { normalizeDirectoryQuery, useDirectoryList } from '../../directory/useDirectoryList'
import { DepartmentEditor } from './DepartmentEditor'
import { DepartmentTree } from './DepartmentTree'
import {
  deleteDepartment, departmentConditions, departmentStatusLabels, fetchDepartments,
  fetchDepartmentTree, rootParentLabel, saveDepartment, updateDepartmentStatus,
} from './departmentsApi'
import type { DepartmentRow } from './departmentsApi'
import './departments.css'

function DepartmentDirectory() {
  const addRef = useRef<HTMLDivElement>(null)
  const { can } = useAuth()
  const [params, setParams] = useSearchParams()
  // 与列表共享缓存前缀、独立查询键：refresh 会同时刷新列表与树
  const tree = useQuery({
    queryKey: ['demo-departments', 'tree'],
    queryFn: ({ signal }) => fetchDepartmentTree(signal),
    retry: false,
  })
  const departments = tree.data?.departments
  const idSet = useMemo(() => new Set(departments?.map((department) => department.id)), [departments])
  const nodeId = readStringParam(params, 'nodeId', 'all')
  const nodeInvalid = tree.isSuccess && nodeId !== 'all' && !idSet.has(nodeId)
  const holdPageCorrection = nodeId !== 'all' && (!tree.isSuccess || !idSet.has(nodeId))
  const conditionOverride = nodeInvalid ? { nodeId: 'all' } : undefined
  const { query, list, update, refresh } = useDirectoryList(
    'demo-departments', fetchDepartments, departmentStatusLabels, departmentConditions,
    { holdPageCorrection, conditionOverride })
  const editor = useDirectoryEditor('部门', saveDepartment, refresh, addRef)
  const confirmation = useDirectoryConfirmation(addRef)
  const treeNodes = useMemo(() => buildTree(departments ?? []), [departments])

  // 无效 nodeId 的单一决策与写入路径（与分类管理一致）
  const fixupKey = nodeInvalid
    ? JSON.stringify(normalizeDirectoryQuery(params, departmentStatusLabels, departmentConditions))
    : ''
  useEffect(() => {
    if (!nodeInvalid || !fixupKey || list.isPlaceholderData || !list.isSuccess || !list.data) return
    const resultPage = list.data.page
    setParams((current) => {
      const now = normalizeDirectoryQuery(current, departmentStatusLabels, departmentConditions)
      if (JSON.stringify(now) !== fixupKey) return current
      return applyListQueryUpdate(current, { nodeId: 'all', page: resultPage }, departmentConditions.defaults)
    }, { replace: true })
  }, [nodeInvalid, fixupKey, list.isPlaceholderData, list.isSuccess, list.data, setParams])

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

  const columns: ColumnProps<DepartmentRow>[] = [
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

  return (
    <>
      <DirectoryHeader entity="部门" addRef={addRef}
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
          <DirectoryFilterBar entity="部门" keywordLabel="部门名称或编码" applied={query}
            statuses={departmentStatusLabels} onApply={(filters) => update({ ...filters, page: 1 })} />
          <DirectoryTable entity="部门" totalLabel="个部门" total={list.isError ? 0 : (list.data?.total ?? 0)}
            query={query} busy={list.isFetching} onPage={(page) => update({ page })}
            onPageSize={(pageSize) => update({ page: 1, pageSize })}>
            <Table className="departments-table__grid" rowKey="id" size="small" columns={columns}
              dataSource={list.isError ? [] : (list.data?.rows ?? [])} pagination={false}
              loading={list.isFetching} empty={<DirectoryEmpty entity="部门" error={list.isError}
                filtered={Boolean(query.keyword || query.status !== 'all' || query.nodeId !== 'all')}
                onRetry={() => void list.refetch()} />} />
          </DirectoryTable>
        </div>
      </div>
      <DepartmentEditor department={editor.row} departments={departments ?? []} {...editor.editorProps} />
      {confirmation.dialog}
    </>
  )
}

export function DepartmentsPage() {
  return <DirectoryPage entity="部门"><DepartmentDirectory /></DirectoryPage>
}
