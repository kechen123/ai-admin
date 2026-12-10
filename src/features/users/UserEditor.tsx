import { Form } from '@douyinfe/semi-ui-19'
import { DirectoryEditor, DirectoryFormSelect } from '@/shared/directory/DirectoryEditor'
import type { EditorStateProps } from '@/shared/directory/DirectoryEditor'
import { textRule } from '@/shared/directory/directoryValidation'
import type { DepartmentOption } from '@/features/system/departments/departmentModel'
import type { RoleOption } from '@/features/system/roles/roleModel'
import { userStatusLabels } from './userModel'
import type { UserFields, UserRow } from './userModel'

const statusOptions = Object.entries(userStatusLabels).map(([value, label]) => ({ value, label }))

interface UserEditorProps extends EditorStateProps<UserFields> {
  user?: UserRow
  /** 部门选项（新增分配只允许启用部门；已有停用部门在编辑时保留） */
  departments: readonly DepartmentOption[]
  /** 角色选项（仅具备分配角色权限的账号可调整） */
  roles: readonly RoleOption[]
  canAssign: boolean
}

export function UserEditor({ user, departments, roles, canAssign, ...props }: UserEditorProps) {
  const currentDepartment = user?.departmentId
  const departmentOptions = departments
    .filter((option) => option.status === 'active' || option.id === currentDepartment)
    .map((option) => ({
      value: option.id,
      label: option.status === 'active' ? option.name : `${option.name}（已停用）`,
    }))
  const roleOptions = roles.map((option) => ({
    value: option.id,
    label: option.status === 'active' ? option.name : `${option.name}（已停用）`,
  }))

  const base = {
    name: user?.name ?? '',
    email: user?.email ?? '',
    departmentId: user?.departmentId ?? '',
    status: user?.status ?? 'active',
    notes: user?.notes ?? '',
  }
  // 无分配角色权限时表单不携带角色字段，提交时保持原关联（防止提权）
  const initial = canAssign ? { ...base, roleIds: user?.roleIds ?? [] } : base

  const normalize = (values: Record<string, string | string[]>): UserFields => ({
    name: String(values.name ?? '').trim(),
    email: String(values.email ?? '').trim().toLowerCase(),
    departmentId: String(values.departmentId ?? ''),
    status: String(values.status ?? 'active') as UserFields['status'],
    notes: String(values.notes ?? '').trim(),
    roleIds: canAssign ? [...((values.roleIds as string[] | undefined) ?? [])] : (user?.roleIds ?? []),
  })

  return (
    <DirectoryEditor {...props} initial={initial} normalize={normalize}>
      <Form.Input field="name" label="姓名" placeholder="请输入姓名"
        rules={[{ ...textRule('姓名须为 2–30 个字符。', (value) => value.length >= 2 && value.length <= 30), required: true }]} />
      <Form.Input field="email" label="邮箱" placeholder="name@example.com" autoComplete="email"
        rules={[{ ...textRule('请输入有效的邮箱地址。', (value) => value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)), required: true }]} />
      <DirectoryFormSelect field="departmentId" label="部门" placeholder="请选择部门" optionList={departmentOptions}
        rules={[{ required: true, message: '请选择部门' }]} />
      {canAssign ? (
        <Form.CheckboxGroup field="roleIds" label="角色" direction="horizontal" className="users-roles"
          options={roleOptions} />
      ) : (
        <Form.Slot label="角色">
          <p className="users-roles__readonly">
            {user?.roleNames?.length ? `当前角色：${user.roleNames.join('、')}` : '当前角色：未分配'}（仅具备分配角色权限的账号可调整）
          </p>
        </Form.Slot>
      )}
      <DirectoryFormSelect field="status" label="状态" optionList={statusOptions}
        rules={[{ required: true, message: '请选择状态' }]} />
      <Form.TextArea field="notes" label="备注" placeholder="选填，最多 200 个字符" rows={3}
        rules={[textRule('备注最多 200 个字符。', (value) => value.length <= 200)]} />
    </DirectoryEditor>
  )
}
