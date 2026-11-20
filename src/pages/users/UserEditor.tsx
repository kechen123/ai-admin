import { Form } from '@douyinfe/semi-ui-19'
import { DirectoryEditor, DirectoryFormSelect } from '../directory/DirectoryEditor'
import type { EditorStateProps } from '../directory/DirectoryEditor'
import { textRule } from '../directory/directoryValidation'
import { userDepartments, userStatusLabels } from './usersApi'
import type { ManagedUser, UserFields } from './usersApi'

const departmentOptions = userDepartments.map((value) => ({ value, label: value }))
const statusOptions = Object.entries(userStatusLabels).map(([value, label]) => ({ value, label }))

function normalize(values: { name: string; email: string; department: string; status: string; notes: string }): UserFields {
  return {
    name: values.name.trim(),
    email: values.email.trim().toLowerCase(),
    department: values.department as UserFields['department'],
    status: values.status as UserFields['status'],
    notes: (values.notes ?? '').trim(),
  }
}

export function UserEditor({ user, ...props }: EditorStateProps<UserFields> & {
  user?: ManagedUser
}) {
  const initial = user
    ? { name: user.name, email: user.email, department: user.department, status: user.status, notes: user.notes }
    : { name: '', email: '', department: '', status: 'active', notes: '' }

  return (
    <DirectoryEditor {...props} initial={initial} normalize={normalize}>
      <Form.Input field="name" label="姓名" placeholder="请输入姓名"
        rules={[{ ...textRule('姓名须为 2–30 个字符。', (value) => value.length >= 2 && value.length <= 30), required: true }]} />
      <Form.Input field="email" label="邮箱" placeholder="name@example.com" autoComplete="email"
        rules={[{ ...textRule('请输入有效的邮箱地址。', (value) => value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)), required: true }]} />
      <DirectoryFormSelect field="department" label="部门" placeholder="请选择部门" optionList={departmentOptions}
        rules={[{ required: true, message: '请选择部门' }]} />
      <DirectoryFormSelect field="status" label="状态" optionList={statusOptions}
        rules={[{ required: true, message: '请选择状态' }]} />
      <Form.TextArea field="notes" label="备注" placeholder="选填，最多 200 个字符" rows={3}
        rules={[textRule('备注最多 200 个字符。', (value) => value.length <= 200)]} />
    </DirectoryEditor>
  )
}
