import { Form } from '@douyinfe/semi-ui-19'
import { DirectoryEditor } from '../../directory/DirectoryEditor'
import type { EditorStateProps } from '../../directory/DirectoryEditor'
import { permissionCatalog } from '../../../app/permissions'
import type { Permission } from '../../../app/permissions'
import { isLockedRole } from './rolesApi'
import type { ManagedRole } from './rolesApi'

export interface RolePermissionFields {
  permissions: Permission[]
}

/** 每个模块一个表单字段，保存时合并为完整授权（避免同字段多勾选组互相覆盖） */
const fieldOf = (key: string) => `p_${key}`

function normalize(values: Record<string, string[]>): RolePermissionFields {
  return {
    permissions: permissionCatalog.flatMap((module) => values[fieldOf(module.key)] ?? []) as Permission[],
  }
}

/** 按模块配置权限（与角色资料分开保存、分开校验） */
export function RolePermissionsDrawer({ role, ...props }: EditorStateProps<RolePermissionFields> & {
  role?: ManagedRole
}) {
  const locked = Boolean(role && isLockedRole(role.id))
  const granted = role?.permissions ?? []
  const initial = Object.fromEntries(permissionCatalog.map((module) => [
    fieldOf(module.key),
    granted.filter((permission) => module.items.some((item) => item.value === permission)),
  ])) as Record<string, string[]>

  return (
    <DirectoryEditor {...props} initial={initial} normalize={normalize}
      title={role ? `配置「${role.name}」的权限` : '配置权限'}>
      {locked ? (
        <p className="roles-locked">内置管理员角色的授权已锁定，始终拥有全部权限。</p>
      ) : null}
      {permissionCatalog.map((module) => (
        <Form.CheckboxGroup key={module.key} field={fieldOf(module.key)} label={module.label}
          disabled={locked} direction="horizontal" className="roles-permissions"
          options={module.items.map((item) => ({ value: item.value, label: item.label }))} />
      ))}
    </DirectoryEditor>
  )
}
