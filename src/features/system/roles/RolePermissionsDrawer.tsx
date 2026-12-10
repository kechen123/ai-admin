import { useState } from 'react'
import { Checkbox, Form, Input, useFormState } from '@douyinfe/semi-ui-19'
import { Search } from 'lucide-react'
import { DirectoryEditor } from '@/shared/directory/DirectoryEditor'
import type { EditorStateProps } from '@/shared/directory/DirectoryEditor'
import { useAuth } from '@/app/auth/authContext'
import { permissionCatalog } from '@/app/auth/permissions'
import type { Permission } from '@/app/auth/permissions'
import { isLockedRole } from './roleModel'
import type { ManagedRole } from './roleModel'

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

function PermissionFields({ initial, disabled }: { initial: Record<string, string[]>; disabled: boolean }) {
  const [search, setSearch] = useState('')
  const [selectedOnly, setSelectedOnly] = useState(false)
  const { values } = useFormState<Record<string, string[]>>()
  const keyword = search.trim().toLowerCase()
  const added: string[] = []
  const removed: string[] = []
  const groups = permissionCatalog.map((module) => {
    const field = fieldOf(module.key)
    const before = initial[field]
    const after = values?.[field] ?? before
    const moduleMatches = module.label.toLowerCase().includes(keyword)
    const items = module.items.map((item) => {
      const selected = after.includes(item.value)
      if (selected && !before.includes(item.value)) added.push(item.label)
      if (!selected && before.includes(item.value)) removed.push(item.label)
      const matches = moduleMatches || `${item.label} ${item.value}`.toLowerCase().includes(keyword)
      return { ...item, visible: matches && (!selectedOnly || selected) }
    })
    return { module, field, items, visible: items.some((item) => item.visible) }
  })

  return (
    <>
      <div className="roles-permissions__controls">
        <Input aria-label="搜索权限" placeholder="搜索模块或权限" value={search} onChange={setSearch} showClear
          prefix={<Search size={15} aria-hidden="true" />} onKeyDown={(event) => {
            if (event.key === 'Enter') event.preventDefault()
          }} />
        <Checkbox checked={selectedOnly} onChange={(event) => setSelectedOnly(Boolean(event.target.checked))}>仅看已选</Checkbox>
      </div>
      <div className="roles-permissions__changes" role="status">
        {added.length ? <div><strong>新增 {added.length} 项</strong> {added.join('、')}</div> : null}
        {removed.length ? <div><strong>移除 {removed.length} 项</strong> {removed.join('、')}</div> : null}
        {!added.length && !removed.length && !disabled ? '暂无权限变更' : null}
      </div>
      {groups.some((group) => group.visible) ? null : <p className="roles-locked">没有符合条件的权限。</p>}
      {groups.map(({ module, field, items, visible }) => (
        <div key={module.key} hidden={!visible}>
          <Form.CheckboxGroup field={field} label={module.label}
            disabled={disabled} direction="horizontal" className="roles-permissions"
            options={items.map((item) => ({
              value: item.value,
              label: item.label,
              className: item.visible ? undefined : 'roles-permissions__hidden',
            }))} />
        </div>
      ))}
    </>
  )
}

/** 按模块配置权限（与角色资料分开保存、分开校验；独立 roles:grant 授权） */
export function RolePermissionsDrawer({ role, memberCount, ...props }: EditorStateProps<RolePermissionFields> & {
  role?: ManagedRole
  memberCount?: number
}) {
  const { can } = useAuth()
  const locked = Boolean(role && isLockedRole(role.id))
  // 独立授权标识：无配置角色权限的账号只读展示，不可保存
  const readonly = !can('roles:grant')
  const granted = role?.permissions ?? []
  const initial = Object.fromEntries(permissionCatalog.map((module) => [
    fieldOf(module.key),
    granted.filter((permission) => module.items.some((item) => item.value === permission)),
  ])) as Record<string, string[]>

  return (
    <DirectoryEditor {...props} initial={initial} normalize={normalize} width="min(640px, 100vw)"
      title={role ? `配置「${role.name}」的权限` : '配置权限'}>
      {memberCount === undefined ? null : <p className="roles-locked">当前关联 {memberCount} 位成员。</p>}
      {locked ? (
        <p className="roles-locked">内置管理员角色的授权已锁定，始终拥有全部权限。</p>
      ) : null}
      {readonly ? (
        <p className="roles-locked">当前账号没有配置角色权限的权限，仅可查看现有授权。</p>
      ) : null}
      <PermissionFields key={`${role?.id}-${props.visible}`} initial={initial} disabled={locked || readonly} />
    </DirectoryEditor>
  )
}
