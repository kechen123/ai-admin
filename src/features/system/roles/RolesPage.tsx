import { useRef, useState } from 'react'
import { Button, Table, Tag } from '@douyinfe/semi-ui-19'
import type { ColumnProps } from '@douyinfe/semi-ui-19/lib/es/table'
import { DirectoryViewSettings } from '@/shared/directory/DirectoryViewSettings'
import { readViewQuery, saveViewQuery } from '@/shared/directory/directoryViewPreference'
import { useDirectoryColumnView } from '@/shared/directory/useDirectoryColumnView'
import { DirectorySortSelect } from '@/shared/directory/DirectorySortSelect'
import { useAuth } from '@/app/auth/authContext'
import { useDirectoryConfirmation } from '@/shared/directory/DirectoryConfirmation'
import { restoreDirectoryFocus } from '@/shared/directory/directoryFocus'
import { useDirectoryEditor } from '@/shared/directory/useDirectoryEditor'
import { DirectoryDate, DirectoryStatus } from '@/shared/directory/DirectoryCells'
import { DirectoryEmpty, DirectoryTable } from '@/shared/directory/DirectoryTable'
import { DirectoryFilterBar } from '@/shared/directory/DirectoryFilters'
import { DirectoryHeader } from '@/shared/directory/DirectoryHeader'
import { RowActions } from '@/shared/directory/DirectoryRowActions'
import { useDirectoryList } from '@/shared/directory/useDirectoryList'
import { RoleEditor } from './RoleEditor'
import { RoleMembersDrawer } from './RoleMembersDrawer'
import { RolePermissionsDrawer } from './RolePermissionsDrawer'
import type { RolePermissionFields } from './RolePermissionsDrawer'
import { deleteRole, fetchRoles, saveRole, saveRolePermissions, updateRoleStatus } from './rolesApi'
import { isLockedRole, roleStatusLabels } from './roleModel'
import type { ManagedRole, RoleRow } from './roleModel'
import './roles.css'

const optionalColumns = { code: '角色编码', permissions: '权限数', memberCount: '成员数', updatedAt: '更新时间' }
const sortOptions = [
  { value: 'name:asc', label: '角色名称升序' },
  { value: 'name:desc', label: '角色名称降序' },
  { value: 'memberCount:desc', label: '成员数从多到少' },
  { value: 'memberCount:asc', label: '成员数从少到多' },
]

export function RolesPage() {
  const addRef = useRef<HTMLDivElement>(null)
  const { can, user } = useAuth()
  const { query, list, update, readCurrentQuery, refresh } = useDirectoryList('demo-roles', fetchRoles, roleStatusLabels)
  const editor = useDirectoryEditor('角色', saveRole, refresh, addRef)
  const permissionEditor = useDirectoryEditor<ManagedRole, RolePermissionFields>(
    '角色授权',
    (fields, id) => saveRolePermissions(id ?? '', fields.permissions),
    refresh,
    addRef,
  )
  const confirmation = useDirectoryConfirmation(addRef)
  const [members, setMembers] = useState<{ role?: ManagedRole; shown: boolean }>()
  const membersOpener = useRef<HTMLElement | null>(null)

  function toggleStatus(button: HTMLElement, role: RoleRow) {
    const disabling = role.status === 'active'
    confirmation.ask(button, {
      title: `${disabling ? '停用' : '启用'}角色「${role.name}」`,
      label: disabling ? '停用' : '启用',
      danger: disabling,
      description: disabling
        ? '停用后，成员将不再获得该角色的授权；原授权配置保留，可随时重新启用。'
        : '启用后，成员将按该角色的授权配置恢复访问能力。',
      run: async () => {
        await updateRoleStatus(role.id, disabling ? 'inactive' : 'active')
        await refresh()
        return disabling ? '已停用角色' : '已启用角色'
      },
    })
  }

  const tableView = useDirectoryColumnView('role', user?.id, optionalColumns)
  const allColumns: ColumnProps<RoleRow>[] = [
    {
      title: '角色名称', dataIndex: 'name', width: 150, ellipsis: { showTitle: true },
      render: (name: string, role) => (
        <span className="roles-table__name" title={name}>
          {name}
          {isLockedRole(role.id) ? <Tag color="blue">内置</Tag> : null}
        </span>
      ),
    },
    { title: '角色编码', dataIndex: 'code', width: 110, ellipsis: { showTitle: true } },
    {
      title: '状态', dataIndex: 'status', width: 76,
      render: (status: RoleRow['status']) =>
        <DirectoryStatus active={status === 'active'}>{roleStatusLabels[status]}</DirectoryStatus>,
    },
    {
      title: '权限数', dataIndex: 'permissions', width: 80, align: 'right',
      render: (permissions: RoleRow['permissions']) =>
        <span className="directory-table__number">{permissions.length}</span>,
    },
    {
      title: '成员数', dataIndex: 'memberCount', width: 80, align: 'right',
      render: (memberCount: number) => <span className="directory-table__number">{memberCount}</span>,
    },
    {
      title: '更新时间', dataIndex: 'updatedAt', width: 156,
      render: (value: string) => <DirectoryDate value={value} />,
    },
    {
      title: '操作', key: 'actions', width: 300,
      render: (_value, role) => (
        <RowActions name={role.name} disabled={list.isPlaceholderData}
          extra={(
            <>
              {can('roles:grant') ? (
                <Button theme="borderless" aria-label={`配置权限 ${role.name}`} disabled={list.isPlaceholderData}
                  onClick={(event) => permissionEditor.open(event.currentTarget, role)}>配置权限</Button>
              ) : null}
              <Button theme="borderless" aria-label={`查看成员 ${role.name}`} disabled={list.isPlaceholderData}
                onClick={(event) => {
                  membersOpener.current = event.currentTarget
                  setMembers({ role, shown: true })
                }}>成员</Button>
              {isLockedRole(role.id) || !can('roles:update') ? null : (
                <Button theme="borderless" type={role.status === 'active' ? 'danger' : 'tertiary'}
                  aria-label={`${role.status === 'active' ? '停用' : '启用'} ${role.name}`}
                  disabled={list.isPlaceholderData}
                  onClick={(event) => toggleStatus(event.currentTarget, role)}>
                  {role.status === 'active' ? '停用' : '启用'}
                </Button>
              )}
            </>
          )}
          onEdit={can('roles:update') ? (button) => editor.open(button, role) : undefined}
          onDelete={can('roles:delete') && !isLockedRole(role.id) ? (button) => confirmation.ask(button, {
            title: '删除角色', label: '删除', danger: true,
            description: `确定删除「${role.name}」吗？角色被用户引用时将无法删除。`,
            run: async () => {
              await deleteRole(role.id)
              await refresh()
              return '已删除角色'
            },
          }) : undefined} />
      ),
    },
  ]
  const { columns, sticky } = tableView.fitColumns(allColumns)

  return (
    <>
      <DirectoryHeader entity="角色" addRef={addRef}
        tools={user ? <DirectoryViewSettings entity="角色" columns={optionalColumns} preferences={tableView.preferences}
          getCurrentQuery={() => saveViewQuery(readCurrentQuery())}
          onApply={(view) => update(readViewQuery(view.query, roleStatusLabels))} /> : null}
        onAdd={can('roles:create') ? editor.open : undefined} />
      <DirectoryFilterBar entity="角色" keywordLabel="角色名称或编码" applied={query} showApplied
        statuses={roleStatusLabels} onApply={(filters) => update({ ...filters, page: 1 })} />
      <DirectoryTable entity="角色" totalLabel="个角色" total={list.isError ? undefined : list.data?.total}
        sectionRef={tableView.sectionRef} sticky={sticky} compactRows={tableView.preferences.compact}
        toolbar={<DirectorySortSelect entity="角色" query={query} options={sortOptions}
          onChange={(sort) => update({ ...sort, page: 1 })} />}
        query={query} busy={list.isFetching} onPage={(page) => update({ page })}
        onPageSize={(pageSize) => update({ page: 1, pageSize })}>
        <Table className={tableView.narrow ? 'directory-grid--narrow' : undefined} rowKey="id" size="small" columns={columns}
          dataSource={list.isError ? [] : (list.data?.rows ?? [])} pagination={false}
          empty={<DirectoryEmpty entity="角色" error={list.isError} loading={list.isPending}
            filtered={Boolean(query.keyword || query.status !== 'all')} onClear={() => update({ keyword: '', status: 'all', page: 1 })}
            onRetry={() => void list.refetch()} />} />
      </DirectoryTable>
      <RoleEditor role={editor.row} {...editor.editorProps} />
      <RolePermissionsDrawer role={permissionEditor.row}
        memberCount={list.data?.rows.find((row) => row.id === permissionEditor.row?.id)?.memberCount}
        {...permissionEditor.editorProps} />
      <RoleMembersDrawer role={members?.role} visible={members?.shown ?? false}
        onClose={() => setMembers((current) => current && { ...current, shown: false })}
        onAfterClose={() => restoreDirectoryFocus(membersOpener.current, addRef.current)} />
      {confirmation.dialog}
    </>
  )
}
