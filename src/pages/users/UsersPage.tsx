import { useRef } from 'react'
import { Avatar, Table } from '@douyinfe/semi-ui-19'
import type { ColumnProps } from '@douyinfe/semi-ui-19/lib/es/table'
import { useAuth } from '../../app/authContext'
import { useDirectoryConfirmation } from '../directory/DirectoryConfirmation'
import { useDirectoryEditor } from '../directory/useDirectoryEditor'
import {
  DirectoryDate, DirectoryEmpty, DirectoryFilterBar, DirectoryHeader, DirectoryPage, DirectoryStatus,
  DirectoryTable, RowActions,
} from '../directory/DirectoryList'
import { useDirectoryList } from '../directory/useDirectoryList'
import { UserEditor } from './UserEditor'
import { deleteUser, fetchUsers, resetUsers, saveUser, userStatusLabels } from './usersApi'
import type { ManagedUser } from './usersApi'
import './users.css'

function UserDirectory() {
  const addRef = useRef<HTMLDivElement>(null)
  const { can } = useAuth()
  const { query, list, update, refresh } = useDirectoryList('demo-users', fetchUsers, userStatusLabels)
  const editor = useDirectoryEditor('用户', saveUser, refresh, addRef)
  const confirmation = useDirectoryConfirmation(addRef)

  const columns: ColumnProps<ManagedUser>[] = [
    {
      title: '用户名称', dataIndex: 'name',
      render: (name: string) => (
        <span className="users-table__person">
          <Avatar size="extra-small" aria-hidden="true" className="users-table__avatar">{name[0]}</Avatar>
          <span title={name} className="users-table__name">{name}</span>
        </span>
      ),
    },
    { title: '邮箱', dataIndex: 'email', width: '30%', ellipsis: { showTitle: true } },
    { title: '部门', dataIndex: 'department', width: 122 },
    {
      title: '状态', dataIndex: 'status', width: 88,
      render: (status: ManagedUser['status']) =>
        <DirectoryStatus active={status === 'active'}>{userStatusLabels[status]}</DirectoryStatus>,
    },
    {
      title: '更新时间', dataIndex: 'updatedAt', width: 160,
      render: (value: string) => <DirectoryDate value={value} />,
    },
    {
      title: '操作', key: 'actions', width: 126,
      render: (_value, user) => (
        <RowActions name={user.name} disabled={list.isPlaceholderData}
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

  return (
    <>
      <DirectoryHeader entity="用户" addRef={addRef}
        onAdd={can('users:create') ? editor.open : undefined}
        onReset={can('users:reset') ? (button) => confirmation.ask(button, {
          title: '恢复用户演示数据', label: '恢复', danger: true,
          description: '恢复后，当前浏览器中的用户演示数据将还原为初始记录。',
          run: async () => {
            await resetUsers()
            await refresh()
            return '已恢复用户演示数据'
          },
        }) : undefined} />
      <DirectoryFilterBar entity="用户" keywordLabel="姓名或邮箱" applied={query} statuses={userStatusLabels}
        onApply={(filters) => update({ ...filters, page: 1 })} />
      <DirectoryTable entity="用户" totalLabel="位用户" total={list.isError ? 0 : (list.data?.total ?? 0)}
        query={query} busy={list.isFetching} onPage={(page) => update({ page })}
        onPageSize={(pageSize) => update({ page: 1, pageSize })}>
        <Table className="users-table__grid" rowKey="id" size="small" columns={columns}
          dataSource={list.isError ? [] : (list.data?.rows ?? [])} pagination={false}
          loading={list.isFetching} empty={<DirectoryEmpty entity="用户" error={list.isError}
            filtered={Boolean(query.keyword || query.status !== 'all')} onRetry={() => void list.refetch()} />} />
      </DirectoryTable>
      <UserEditor user={editor.row} {...editor.editorProps} />
      {confirmation.dialog}
    </>
  )
}

export function UsersPage() {
  return <DirectoryPage entity="用户"><UserDirectory /></DirectoryPage>
}
