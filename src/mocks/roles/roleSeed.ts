import type { ManagedRole } from '@/features/system/roles/roleModel'

/** 角色种子：三种演示账号绑定的角色 + 两个管理演示用角色（引用 / 未引用对照） */
export const roleSeed: ManagedRole[] = [
  {
    id: 'role-admin',
    name: '管理员',
    code: 'admin',
    status: 'active',
    permissions: [
      'users:view', 'users:create', 'users:update', 'users:delete', 'users:assign', 'users:reset',
      'products:view', 'products:create', 'products:update', 'products:delete', 'products:reset',
      'categories:view', 'categories:create', 'categories:update', 'categories:delete',
      'roles:view', 'roles:create', 'roles:update', 'roles:delete', 'roles:grant',
      'departments:view', 'departments:create', 'departments:update', 'departments:delete',
      'menus:view', 'menus:create', 'menus:update', 'menus:delete',
      'dictionaries:view', 'dictionaries:create', 'dictionaries:update', 'dictionaries:delete', 'dictionaries:consume',
      'logs:view',
      'design-system:view',
    ],
    updatedAt: '2026-11-15T09:00:00.000Z',
  },
  {
    id: 'role-staff',
    name: '普通员工',
    code: 'staff',
    status: 'active',
    permissions: ['users:view', 'products:view', 'products:update', 'categories:view', 'dictionaries:consume', 'design-system:view'],
    updatedAt: '2026-11-15T09:00:00.000Z',
  },
  {
    id: 'role-viewer',
    name: '只读人员',
    code: 'viewer',
    status: 'active',
    permissions: ['products:view', 'categories:view', 'dictionaries:consume', 'design-system:view'],
    updatedAt: '2026-11-15T09:00:00.000Z',
  },
  {
    id: 'role-ops',
    name: '运营助理',
    code: 'ops',
    status: 'active',
    permissions: ['users:view', 'products:view', 'products:update', 'categories:view', 'dictionaries:consume', 'design-system:view'],
    updatedAt: '2026-11-16T09:00:00.000Z',
  },
  {
    id: 'role-legacy',
    name: '历史角色',
    code: 'legacy',
    status: 'inactive',
    permissions: ['products:view'],
    updatedAt: '2026-11-14T09:00:00.000Z',
  },
]
