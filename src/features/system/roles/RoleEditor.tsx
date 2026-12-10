import { Form } from '@douyinfe/semi-ui-19'
import { DirectoryEditor, DirectoryFormSelect } from '@/shared/directory/DirectoryEditor'
import type { EditorStateProps } from '@/shared/directory/DirectoryEditor'
import { textRule } from '@/shared/directory/directoryValidation'
import { isLockedRole, roleStatusLabels, validRoleCode } from './roleModel'
import type { ManagedRole, RoleFields } from './roleModel'

const statusOptions = Object.entries(roleStatusLabels).map(([value, label]) => ({ value, label }))

function normalize(values: { name: string; code: string; status: string }): RoleFields {
  return {
    name: values.name.trim(),
    code: values.code.trim(),
    status: values.status as RoleFields['status'],
    permissions: [],
  }
}

/** 角色资料编辑（与权限配置分开）：名称、唯一编码、状态 */
export function RoleEditor({ role, ...props }: EditorStateProps<RoleFields> & {
  role?: ManagedRole
}) {
  const locked = Boolean(role && isLockedRole(role.id))
  const initial = role
    ? { name: role.name, code: role.code, status: role.status }
    : { name: '', code: '', status: 'active' }

  return (
    <DirectoryEditor {...props} initial={initial} normalize={normalize}>
      <Form.Input field="name" label="角色名称" placeholder="请输入角色名称"
        rules={[{ ...textRule('角色名称须为 2–30 个字符。', (value) => value.length >= 2 && value.length <= 30), required: true }]} />
      <Form.Input field="code" label="角色编码" placeholder="如 staff"
        rules={[{ ...textRule('角色编码须为 2–30 个字母、数字、连字符或下划线。', validRoleCode), required: true }]} />
      <DirectoryFormSelect field="status" label="状态" optionList={statusOptions}
        disabled={locked}
        rules={[{ required: true, message: '请选择状态' }]} />
    </DirectoryEditor>
  )
}
