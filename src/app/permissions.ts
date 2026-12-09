/**
 * 统一权限目录、纯判断函数。
 * 页面访问用 <模块>:view，操作用 create / update / delete 等标识；
 * 页面访问、菜单可见和操作判断都基于 Mock 会话返回的同一份有效权限。
 */

export type Permission =
  | 'users:view' | 'users:create' | 'users:update' | 'users:delete' | 'users:assign' | 'users:reset'
  | 'products:view' | 'products:create' | 'products:update' | 'products:delete' | 'products:reset'
  | 'categories:view' | 'categories:create' | 'categories:update' | 'categories:delete'
  | 'roles:view' | 'roles:create' | 'roles:update' | 'roles:delete' | 'roles:grant'
  | 'departments:view' | 'departments:create' | 'departments:update' | 'departments:delete'
  | 'menus:view' | 'menus:create' | 'menus:update' | 'menus:delete'
  | 'dictionaries:view' | 'dictionaries:create' | 'dictionaries:update' | 'dictionaries:delete' | 'dictionaries:consume'
  | 'logs:view'
  | 'design-system:view'

export interface PermissionItem {
  value: Permission
  label: string
}

export interface PermissionModule {
  /** 模块标识（角色授权配置按模块分组） */
  key: string
  /** 模块显示名 */
  label: string
  items: PermissionItem[]
}

export const permissionCatalog: PermissionModule[] = [
  {
    key: 'users', label: '用户管理', items: [
      { value: 'users:view', label: '查看用户' },
      { value: 'users:create', label: '新增用户' },
      { value: 'users:update', label: '编辑用户' },
      { value: 'users:delete', label: '删除用户' },
      { value: 'users:assign', label: '分配角色' },
      { value: 'users:reset', label: '恢复用户演示数据' },
    ],
  },
  {
    key: 'products', label: '商品管理', items: [
      { value: 'products:view', label: '查看商品' },
      { value: 'products:create', label: '新增商品' },
      { value: 'products:update', label: '编辑商品' },
      { value: 'products:delete', label: '删除商品' },
      { value: 'products:reset', label: '恢复商品演示数据' },
    ],
  },
  {
    key: 'categories', label: '分类管理', items: [
      { value: 'categories:view', label: '查看分类' },
      { value: 'categories:create', label: '新增分类' },
      { value: 'categories:update', label: '编辑分类' },
      { value: 'categories:delete', label: '删除分类' },
    ],
  },
  {
    key: 'roles', label: '角色管理', items: [
      { value: 'roles:view', label: '查看角色' },
      { value: 'roles:create', label: '新增角色' },
      { value: 'roles:update', label: '编辑角色' },
      { value: 'roles:delete', label: '删除角色' },
      { value: 'roles:grant', label: '配置角色权限' },
    ],
  },
  {
    key: 'departments', label: '部门管理', items: [
      { value: 'departments:view', label: '查看部门' },
      { value: 'departments:create', label: '新增部门' },
      { value: 'departments:update', label: '编辑部门' },
      { value: 'departments:delete', label: '删除部门' },
    ],
  },
  {
    key: 'menus', label: '菜单管理', items: [
      { value: 'menus:view', label: '查看菜单' },
      { value: 'menus:create', label: '新增菜单' },
      { value: 'menus:update', label: '编辑菜单' },
      { value: 'menus:delete', label: '删除菜单' },
    ],
  },
  {
    key: 'dictionaries', label: '数据字典', items: [
      { value: 'dictionaries:view', label: '查看字典' },
      { value: 'dictionaries:create', label: '新增字典' },
      { value: 'dictionaries:update', label: '编辑字典' },
      { value: 'dictionaries:delete', label: '删除字典' },
      { value: 'dictionaries:consume', label: '消费字典选项' },
    ],
  },
  {
    key: 'logs', label: '操作日志', items: [
      { value: 'logs:view', label: '查看操作日志' },
    ],
  },
  {
    key: 'design-system', label: '设计系统', items: [
      { value: 'design-system:view', label: '查看设计系统' },
    ],
  },
]

export const allPermissions: readonly Permission[] = permissionCatalog
  .flatMap((module) => module.items.map((item) => item.value))

const permissionSet: ReadonlySet<string> = new Set(allPermissions)

export function isPermission(value: unknown): value is Permission {
  return typeof value === 'string' && permissionSet.has(value)
}

/** 权限判断：required 为空表示仅需登录；授权集合取自 Mock 返回的同一份有效权限 */
export function hasPermission(granted: readonly string[], required: Permission | undefined): boolean {
  return required === undefined || granted.includes(required)
}

export interface RolePermissionSource {
  id: string
  status: string
  permissions: readonly string[]
}

export interface ResolvedIdentity {
  roleIds: readonly string[]
  /** 演示管理员等完全授权账号：始终拥有全部权限（锁定授权） */
  fullAccess: boolean
}

/**
 * 计算有效权限：多角色取启用角色授权的并集；
 * 无效权限值在并集时被过滤；完全授权账号恒返回全部权限。
 */
export function resolvePermissions(identity: ResolvedIdentity, roles: readonly RolePermissionSource[]): Permission[] {
  if (identity.fullAccess) return [...allPermissions]
  const granted = new Set<Permission>()
  for (const roleId of identity.roleIds) {
    const role = roles.find((entry) => entry.id === roleId)
    if (!role || role.status !== 'active') continue
    for (const permission of role.permissions) {
      if (isPermission(permission)) granted.add(permission)
    }
  }
  return [...granted]
}
