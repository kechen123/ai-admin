import { Form } from '@douyinfe/semi-ui-19'
import { DirectoryEditor, DirectoryFormSelect } from '@/shared/directory/DirectoryEditor'
import type { EditorStateProps } from '@/shared/directory/DirectoryEditor'
import { textRule } from '@/shared/directory/directoryValidation'
import { dictionaryStatusLabels } from './dictionaryModel'
import type { DictionaryTypeFields, ManagedDictionaryType } from './dictionaryModel'

const statusOptions = Object.entries(dictionaryStatusLabels).map(([value, label]) => ({ value, label }))

function normalize(values: { name: string; code: string; status: string }): DictionaryTypeFields {
  return {
    name: values.name.trim(),
    code: values.code.trim(),
    status: values.status as DictionaryTypeFields['status'],
  }
}

/** 字典类型编辑（名称、全局唯一编码、状态） */
export function DictionaryEditor({ dictionaryType, ...props }: EditorStateProps<DictionaryTypeFields> & {
  dictionaryType?: ManagedDictionaryType
}) {
  const initial = dictionaryType
    ? { name: dictionaryType.name, code: dictionaryType.code, status: dictionaryType.status }
    : { name: '', code: '', status: 'active' }

  return (
    <DirectoryEditor {...props} initial={initial} normalize={normalize}>
      <Form.Input field="name" label="类型名称" placeholder="请输入类型名称"
        rules={[{ ...textRule('类型名称须为 1–30 个字符。', (value) => value.length >= 1 && value.length <= 30), required: true }]} />
      <Form.Input field="code" label="类型编码" placeholder="如 user-status"
        rules={[{ ...textRule('类型编码须为 2–30 个字母、数字、连字符或下划线。', (value) => /^[a-zA-Z0-9_-]{2,30}$/.test(value.trim())), required: true }]} />
      <DirectoryFormSelect field="status" label="状态" optionList={statusOptions}
        rules={[{ required: true, message: '请选择状态' }]} />
    </DirectoryEditor>
  )
}
