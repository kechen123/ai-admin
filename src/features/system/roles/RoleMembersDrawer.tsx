import { useQuery } from '@tanstack/react-query'
import { Banner, SideSheet, Table } from '@douyinfe/semi-ui-19'
import type { ColumnProps } from '@douyinfe/semi-ui-19/lib/es/table'
import { DirectoryStatus } from '@/shared/directory/DirectoryCells'
import { fetchRoleMembers } from './rolesApi'
import { memberStatusLabels } from './roleModel'
import type { ManagedRole, RoleMember } from './roleModel'

interface RoleMembersDrawerProps {
  role?: ManagedRole
  visible: boolean
  onClose: () => void
  onAfterClose: () => void
}

/** 角色成员：从真实用户关联查询，只读展示 */
export function RoleMembersDrawer({ role, visible, onClose, onAfterClose }: RoleMembersDrawerProps) {
  const id = role?.id
  // 与角色列表共用缓存前缀，资料与关联变化后一次刷新全部生效
  const members = useQuery({
    queryKey: ['demo-roles', 'members', id],
    queryFn: ({ signal }) => fetchRoleMembers(id ?? '', signal),
    enabled: visible && Boolean(id),
    retry: false,
  })

  const columns: ColumnProps<RoleMember>[] = [
    { title: '用户名称', dataIndex: 'name', ellipsis: { showTitle: true } },
    {
      title: '状态', dataIndex: 'status', width: 88,
      render: (status: RoleMember['status']) =>
        <DirectoryStatus active={status === 'active'}>{memberStatusLabels[status]}</DirectoryStatus>,
    },
  ]

  return (
    <SideSheet title={role ? `「${role.name}」的成员` : '角色成员'}
      aria-label={role ? `${role.name}成员` : '角色成员'} visible={visible}
      width="min(420px, 100vw)" closeOnEsc closable maskClosable={false} onCancel={onClose}
      afterVisibleChange={(shown) => { if (!shown) onAfterClose() }}>
      {members.isError
        ? <Banner type="danger" closeIcon={null} description="成员列表加载失败，请重试。" />
        : (
          <Table<RoleMember> rowKey="id" size="small" columns={columns} pagination={false}
            loading={members.isFetching} dataSource={members.data?.members ?? []}
            empty={<p className="roles-members__empty">暂无成员。分配该角色后，用户会出现在这里。</p>} />
        )}
    </SideSheet>
  )
}
