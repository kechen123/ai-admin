import { useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Avatar, Table } from '@douyinfe/semi-ui-19'
import type { ColumnProps } from '@douyinfe/semi-ui-19/lib/es/table'
import { Link } from 'react-router-dom'
import { useAuth } from '@/app/auth/authContext'
import { useDirectoryConfirmation } from '@/shared/directory/DirectoryConfirmation'
import { useDirectoryEditor } from '@/shared/directory/useDirectoryEditor'
import { DirectoryDate, DirectoryStatus } from '@/shared/directory/DirectoryCells'
import { DirectoryEmpty, DirectoryTable } from '@/shared/directory/DirectoryTable'
import { DirectoryFilterBar } from '@/shared/directory/DirectoryFilters'
import { DirectoryListActions } from '@/shared/directory/DirectoryListActions'
import { RowActions } from '@/shared/directory/DirectoryRowActions'
import { useDirectoryList } from '@/shared/directory/useDirectoryList'
import { DirectoryDetails } from '@/shared/directory/DirectoryDetails'
import { DirectorySortSelect } from '@/shared/directory/DirectorySortSelect'
import { readViewQuery, saveViewQuery, useDirectoryPreferences } from '@/shared/directory/directoryViewPreference'
import { useDirectoryWidth } from '@/shared/directory/useDirectoryWidth'
import { useRecordLocation } from '@/shared/directory/useRecordLocation'
import { fetchDepartmentOptions } from '@/features/system/departments/departmentsApi'
import { fetchRoleOptions } from '@/features/system/roles/rolesApi'
import { UserEditor } from './UserEditor'
import { deleteUser, fetchUser, fetchUsers, resetUsers, saveUser } from './usersApi'
import { matchesUserFilters, userStatusLabels } from './userModel'
import type { UserFields, UserRow } from './userModel'
import './users.css'

const listKey = 'demo-users'
const detailKey = [listKey, 'detail']
const optionalColumns = { email: '邮箱', departmentName: '部门', roleNames: '角色', updatedAt: '更新时间' }
const sortOptions = [
  { value: 'name:asc', label: '姓名升序' }, { value: 'name:desc', label: '姓名降序' },
  { value: 'email:asc', label: '邮箱升序' }, { value: 'email:desc', label: '邮箱降序' },
]

export function UsersPage() {
  const addRef = useRef<HTMLDivElement>(null)
  const { can, user } = useAuth()
  const detail = useRecordLocation('user', addRef)
  const { sectionRef, width } = useDirectoryWidth()
  const compact = width > 0 && width < 800
  const preferences = useDirectoryPreferences('user', user?.id, optionalColumns)
  const { query, list, update, readCurrentQuery, refresh } = useDirectoryList(listKey, fetchUsers, userStatusLabels, undefined,
    { holdPageCorrection: Boolean(detail.id) })
  const editor = useDirectoryEditor<UserRow, UserFields>('用户', saveUser, refresh, addRef, (row, editing) => {
    const message = editing ? `已保存「${row.name}」` : `已新增「${row.name}」`
    return matchesUserFilters(row, query) ? message : `${message}，该用户不在当前筛选结果中。`
  })
  const confirmation = useDirectoryConfirmation(addRef)
  const canEdit = can('users:create') || can('users:update')
  const canAssign = can('users:assign')

  // 用户表单所需的最小选项数据（与管理页完整列表分别授权）；
  // 部门 / 角色改名后经缓存前缀失效，一次刷新选项与关联显示
  const departmentOptions = useQuery({
    queryKey: ['demo-departments', 'options'],
    queryFn: ({ signal }) => fetchDepartmentOptions(signal),
    enabled: canEdit,
    retry: false,
  })
  const roleOptions = useQuery({
    queryKey: ['demo-roles', 'options'],
    queryFn: ({ signal }) => fetchRoleOptions(signal),
    enabled: canAssign,
    retry: false,
  })

  const allColumns: ColumnProps<UserRow>[] = [
    {
      title: '用户名称', dataIndex: 'name',
      render: (name: string, row) => (
        <span className="users-table__person">
          <Avatar size="extra-small" aria-hidden="true" className="users-table__avatar">{name[0]}</Avatar>
          <span className="directory-row-name">
            <Link {...detail.link(row.id, name)}>{name}</Link>
            {!preferences.hidden.includes('email') ? <small title={row.email}>{row.email}</small> : null}
          </span>
        </span>
      ),
    },
    {
      title: '部门', dataIndex: 'departmentName', width: 120, ellipsis: { showTitle: true },
      render: (departmentName: string | null) => (
        <span title={departmentName ?? '未分配'}>{departmentName ?? '—'}</span>
      ),
    },
    {
      title: '角色', dataIndex: 'roleNames', width: 150, ellipsis: { showTitle: true },
      render: (roleNames: string[]) => {
        const text = roleNames.length ? roleNames.join('、') : '未分配'
        return <span title={text}>{text}</span>
      },
    },
    {
      title: '状态', dataIndex: 'status', width: compact ? 62 : 88,
      render: (status: UserRow['status']) =>
        <DirectoryStatus active={status === 'active'}>{userStatusLabels[status]}</DirectoryStatus>,
    },
    {
      title: '更新时间', dataIndex: 'updatedAt', width: 160,
      render: (value: string) => <DirectoryDate value={value} />,
    },
    {
      title: '操作', key: 'actions', width: compact ? 105 : 126,
      render: (_value, user) => (
        <RowActions deleteInMenu name={user.name} disabled={list.isPlaceholderData}
          onEdit={can('users:update') ? (button) => editor.open(button, user) : undefined}
          onDelete={can('users:delete') ? (button) => confirmation.ask(button, {
            title: '删除用户', label: '删除', danger: true,
            description: `确定删除「${user.name}」吗？这会移除此条演示记录。`,
            run: async () => {
              await deleteUser(user.id)
              await refresh()
              return '已删除用户'
            },
          }) : undefined} />
      ),
    },
  ]
  const columns = allColumns.filter(({ dataIndex, key }) => (
    !(key === 'actions' && !can('users:update') && !can('users:delete')) &&
    !(dataIndex && Object.hasOwn(optionalColumns, dataIndex) && (compact || preferences.hidden.includes(dataIndex)))
  ))
  const filtered = Boolean(query.keyword || query.status !== 'all')

  const sort = <DirectorySortSelect entity="用户" query={query} options={sortOptions} size="default"
    onChange={(next) => update({ ...next, page: 1 })} />
  return (
    <div className="directory-standard-page">
      <h1 className="directory-standard-page__title">用户管理</h1>
      <DirectoryTable entity="用户" totalLabel="位用户" total={list.isError ? undefined : list.data?.total}
        sectionRef={sectionRef} sticky compactRows={preferences.compact}
        header={<DirectoryFilterBar entity="用户" keywordLabel="姓名或邮箱" applied={query} statuses={userStatusLabels}
          showApplied onApply={(filters) => update({ ...filters, page: 1 })}
          tools={<DirectoryListActions entity="用户" sort={sort} addRef={addRef}
            viewSettings={user ? {
              columns: optionalColumns,
              preferences,
              getCurrentQuery: () => saveViewQuery(readCurrentQuery()),
              onApply: (view) => update(readViewQuery(view.query, userStatusLabels)),
            } : undefined}
            onAdd={can('users:create') ? editor.open : undefined}
            onReset={can('users:reset') ? (button) => confirmation.ask(button, {
              title: '恢复用户演示数据', label: '恢复', danger: true,
              description: '恢复后，当前浏览器中的用户演示数据将还原为初始记录（保留现有的角色与部门配置）。',
              run: async () => {
                await resetUsers()
                await refresh()
                return '已恢复用户演示数据'
              },
            }) : undefined} />} />}
        query={query} busy={list.isFetching} onPage={(page) => update({ page })}
        onPageSize={(pageSize) => update({ page: 1, pageSize })}>
        <Table className={compact ? 'users-table__grid directory-grid--narrow' : 'users-table__grid'} rowKey="id" size="small" columns={columns}
          dataSource={list.isError ? [] : (list.data?.rows ?? [])} pagination={false}
          empty={<DirectoryEmpty entity="用户" error={list.isError} loading={list.isPending}
            filtered={filtered} onClear={() => update({ keyword: '', status: 'all', page: 1 })}
            onRetry={() => void list.refetch()} />} />
      </DirectoryTable>
      <DirectoryDetails {...detail} entity="用户" queryKey={detailKey} fetch={fetchUser}>
        {(row) => <>
          <div><dt>邮箱</dt><dd>{row.email}</dd></div>
          <div><dt>状态</dt><dd><DirectoryStatus active={row.status === 'active'}>{userStatusLabels[row.status]}</DirectoryStatus></dd></div>
          <div><dt>部门</dt><dd>{row.departmentName ?? '未分配'}</dd></div>
          <div><dt>角色</dt><dd>{row.roleNames.join('、') || '未分配'}</dd></div>
          <div><dt>更新时间</dt><dd><DirectoryDate value={row.updatedAt} /></dd></div>
          <div className="directory-detail__notes"><dt>备注</dt><dd>{row.notes || '无备注'}</dd></div>
        </>}
      </DirectoryDetails>
      <UserEditor user={editor.row} canAssign={canAssign}
        departments={departmentOptions.data?.departments ?? []}
        roles={roleOptions.data?.roles ?? []}
        {...editor.editorProps} />
      {confirmation.dialog}
    </div>
  )
}
