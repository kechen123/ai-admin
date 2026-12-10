import { isSafeIntegerText } from '@/shared/lib/validation'
import { useMemo } from 'react'
import { Form } from '@douyinfe/semi-ui-19'
import { DirectoryEditor, DirectoryFormSelect } from '@/shared/directory/DirectoryEditor'
import type { EditorStateProps } from '@/shared/directory/DirectoryEditor'
import { textRule } from '@/shared/directory/directoryValidation'
import { categoryStatusLabels, rootParentLabel } from './categoryModel'
import type { CategoryFields, ManagedCategory } from './categoryModel'
import { buildCategoryTree, collectSubtreeIds, flattenTree } from './categoryHierarchy'

const statusOptions = Object.entries(categoryStatusLabels).map(([value, label]) => ({ value, label }))

function normalize(values: {
  name: string; code: string; parentId: string; sortOrder: string; status: string
}): CategoryFields {
  return {
    name: values.name.trim(),
    code: values.code.trim(),
    parentId: values.parentId || null,
    sortOrder: Number(values.sortOrder),
    status: values.status as CategoryFields['status'],
  }
}

export function CategoryEditor({ category, categories, ...props }: EditorStateProps<CategoryFields> & {
  /** 当前编辑的记录；缺省为新增 */
  category?: ManagedCategory
  /** 全量分类数据（来自树端点），用于计算上级选项 */
  categories: readonly ManagedCategory[]
}) {
  const initial = category
    ? { name: category.name, code: category.code, parentId: category.parentId ?? '',
        sortOrder: String(category.sortOrder), status: category.status }
    : { name: '', code: '', parentId: '', sortOrder: '', status: 'active' }

  // 上级选项按树序展示，并排除自身及全部后代（防止成环）
  const parentOptions = useMemo(() => {
    const excluded = category ? collectSubtreeIds(categories, category.id) : new Set<string>()
    return [
      { value: '', label: rootParentLabel },
      ...flattenTree(buildCategoryTree(categories)).filter((node) => !excluded.has(node.id))
        .map((node) => ({ value: node.id, label: node.name })),
    ]
  }, [categories, category])

  return (
    <DirectoryEditor {...props} initial={initial} normalize={normalize}>
      <Form.Input field="name" label="分类名称" placeholder="请输入分类名称"
        rules={[{ ...textRule('请输入分类名称。', Boolean), required: true }]} />
      <Form.Input field="code" label="分类编码" placeholder="请输入分类编码"
        rules={[{ ...textRule('请输入分类编码。', Boolean), required: true }]} />
      <DirectoryFormSelect field="parentId" label="上级分类" optionList={parentOptions} />
      <Form.Input field="sortOrder" label="排序值" inputMode="numeric" placeholder="请输入排序值"
        rules={[{ ...textRule('请输入安全范围内的整数排序值。', isSafeIntegerText), required: true }]} />
      <DirectoryFormSelect field="status" label="状态" optionList={statusOptions}
        rules={[{ required: true, message: '请选择状态' }]} />
    </DirectoryEditor>
  )
}
