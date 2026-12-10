import { isSafeIntegerText } from '@/shared/lib/validation'
import { useMemo } from 'react'
import { Form } from '@douyinfe/semi-ui-19'
import { DirectoryEditor, DirectoryFormSelect } from '@/shared/directory/DirectoryEditor'
import type { EditorStateProps } from '@/shared/directory/DirectoryEditor'
import { textRule } from '@/shared/directory/directoryValidation'
import { buildTree, collectSubtreeIds, flattenTree } from '@/shared/lib/hierarchy'
import { departmentStatusLabels, rootParentLabel } from './departmentModel'
import type { DepartmentFields, ManagedDepartment } from './departmentModel'

const statusOptions = Object.entries(departmentStatusLabels).map(([value, label]) => ({ value, label }))

function normalize(values: {
  name: string; code: string; parentId: string; leader: string; contact: string; sortOrder: string; status: string
}): DepartmentFields {
  return {
    name: values.name.trim(),
    code: values.code.trim(),
    parentId: values.parentId || null,
    leader: (values.leader ?? '').trim(),
    contact: (values.contact ?? '').trim(),
    sortOrder: Number(values.sortOrder),
    status: values.status as DepartmentFields['status'],
  }
}

export function DepartmentEditor({ department, departments, ...props }: EditorStateProps<DepartmentFields> & {
  /** 当前编辑的记录；缺省为新增 */
  department?: ManagedDepartment
  /** 全量部门数据（来自树端点），用于计算上级选项 */
  departments: readonly ManagedDepartment[]
}) {
  const initial = department
    ? {
        name: department.name, code: department.code, parentId: department.parentId ?? '',
        leader: department.leader, contact: department.contact,
        sortOrder: String(department.sortOrder), status: department.status,
      }
    : { name: '', code: '', parentId: '', leader: '', contact: '', sortOrder: '', status: 'active' }

  // 上级选项按树序展示，并排除自身及全部后代（防止成环）
  const parentOptions = useMemo(() => {
    const excluded = department ? collectSubtreeIds(departments, department.id) : new Set<string>()
    return [
      { value: '', label: rootParentLabel },
      ...flattenTree(buildTree(departments)).filter((node) => !excluded.has(node.id))
        .map((node) => ({ value: node.id, label: node.name })),
    ]
  }, [departments, department])

  return (
    <DirectoryEditor {...props} initial={initial} normalize={normalize}>
      <Form.Input field="name" label="部门名称" placeholder="请输入部门名称"
        rules={[{ ...textRule('部门名称须为 2–30 个字符。', (value) => value.length >= 2 && value.length <= 30), required: true }]} />
      <Form.Input field="code" label="部门编码" placeholder="如 engineering"
        rules={[{ ...textRule('部门编码须为 2–30 个字母、数字、连字符或下划线。', (value) => /^[a-zA-Z0-9_-]{2,30}$/.test(value.trim())), required: true }]} />
      <DirectoryFormSelect field="parentId" label="上级部门" optionList={parentOptions} />
      <Form.Input field="leader" label="负责人" placeholder="选填，最多 30 个字符"
        rules={[textRule('负责人最多 30 个字符。', (value) => value.length <= 30)]} />
      <Form.Input field="contact" label="联系方式" placeholder="选填，最多 60 个字符"
        rules={[textRule('联系方式最多 60 个字符。', (value) => value.length <= 60)]} />
      <Form.Input field="sortOrder" label="排序值" inputMode="numeric" placeholder="请输入排序值"
        rules={[{ ...textRule('请输入安全范围内的整数排序值。', isSafeIntegerText), required: true }]} />
      <DirectoryFormSelect field="status" label="状态" optionList={statusOptions}
        rules={[{ required: true, message: '请选择状态' }]} />
    </DirectoryEditor>
  )
}
