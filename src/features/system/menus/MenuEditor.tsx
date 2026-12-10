import { isSafeIntegerText } from '@/shared/lib/validation'
import { useMemo, useState } from 'react'
import { Form, useFormApi } from '@douyinfe/semi-ui-19'
import { DirectoryEditor, DirectoryFormSelect } from '@/shared/directory/DirectoryEditor'
import type { EditorStateProps } from '@/shared/directory/DirectoryEditor'
import { textRule } from '@/shared/directory/directoryValidation'
import { buildTree, collectSubtreeIds, flattenTree } from '@/shared/lib/hierarchy'
import { appRoutes } from '@/app/routing/routeRegistry'
import { menuIconOptions, menuNodeTypeLabels, menuPermissionOptions } from './menuModel'
import type { ManagedMenu, MenuFields, MenuNodeType } from './menuModel'

const typeOptions = Object.entries(menuNodeTypeLabels).map(([value, label]) => ({ value, label }))
const visibleOptions = [
  { value: 'true', label: '显示' },
  { value: 'false', label: '隐藏' },
]

function normalize(values: Record<string, string>): MenuFields {
  const type: MenuNodeType = values.type === 'page' ? 'page' : 'group'
  return {
    name: values.name.trim(),
    type,
    routeId: type === 'page' ? (values.routeId ?? '') : null,
    icon: values.icon,
    parentId: values.parentId || null,
    sortOrder: Number(values.sortOrder),
    visible: values.visible === 'true',
    permission: (values.permission || null) as MenuFields['permission'],
  }
}

export function MenuEditor({ menu, menus, ...props }: EditorStateProps<MenuFields> & {
  menu?: ManagedMenu
  menus: readonly ManagedMenu[]
}) {
  const initial = {
    name: menu?.name ?? '',
    type: menu?.type ?? 'page',
    icon: menu?.icon ?? '',
    parentId: menu?.parentId ?? '',
    routeId: menu?.routeId ?? '',
    sortOrder: menu ? String(menu.sortOrder) : '',
    visible: String(menu?.visible ?? true),
    permission: menu?.permission ?? '',
  }
  const hasChildren = Boolean(menu && menus.some((entry) => entry.parentId === menu.id))
  // 类型联动状态随编辑行切换（渲染期同步，同 DirectoryFilterBar 的 draft 同步模式）
  const rowKey = menu?.id ?? ''
  const [typeState, setTypeState] = useState({ key: rowKey, type: initial.type as MenuNodeType })
  if (typeState.key !== rowKey) setTypeState({ key: rowKey, type: initial.type as MenuNodeType })
  const type = typeState.type
  // 注册路由选项（惰性计算，避免与路由注册表形成模块初始化环）
  const routeOptions = useMemo(
    () => appRoutes.map((route) => ({ value: route.id, label: route.title })),
    [],
  )

  // 上级选项只允许分组与根（页面链接不能包含子项），并排除自身及全部后代
  const parentOptions = useMemo(() => {
    const excluded = menu ? collectSubtreeIds(menus, menu.id) : new Set<string>()
    return [
      { value: '', label: '无上级菜单' },
      ...flattenTree(buildTree(menus))
        .filter((node) => !excluded.has(node.id) && node.type === 'group')
        .map((node) => ({ value: node.id, label: node.name })),
    ]
  }, [menus, menu])

  return (
    <DirectoryEditor {...props} initial={initial} normalize={normalize}>
      <TypeSelect disabled={props.editing && hasChildren}
        onChange={(next) => setTypeState({ key: rowKey, type: next })} />
      {type === 'page' ? (
        <DirectoryFormSelect field="routeId" label="路由" optionList={routeOptions}
          placeholder="请选择已注册路由"
          rules={[{ required: true, message: '请选择已注册的路由' }]} />
      ) : null}
      <Form.Input field="name" label="菜单名称" placeholder="请输入菜单名称"
        rules={[{ ...textRule('菜单名称须为 2–30 个字符。', (value) => value.length >= 2 && value.length <= 30), required: true }]} />
      <DirectoryFormSelect field="icon" label="图标" optionList={menuIconOptions}
        placeholder="请选择图标（白名单）"
        rules={[{ required: true, message: '请选择白名单内的图标' }]} />
      <DirectoryFormSelect field="parentId" label="上级菜单" optionList={parentOptions} />
      <Form.Input field="sortOrder" label="排序值" inputMode="numeric" placeholder="请输入排序值"
        rules={[{ ...textRule('请输入安全范围内的整数排序值。', isSafeIntegerText), required: true }]} />
      <DirectoryFormSelect field="visible" label="显示状态" optionList={visibleOptions}
        rules={[{ required: true, message: '请选择显示状态' }]} />
      <DirectoryFormSelect field="permission" label="菜单可见权限" optionList={menuPermissionOptions} />
    </DirectoryEditor>
  )
}

/** 菜单类型选择：切换时联动路由字段；已有子项的分组不能改为页面链接 */
function TypeSelect({ disabled, onChange }: {
  disabled: boolean
  onChange: (type: MenuNodeType) => void
}) {
  const form = useFormApi()
  return (
    <Form.Select field="type" label="菜单类型" optionList={typeOptions} disabled={disabled}
      rules={[{ required: true, message: '请选择菜单类型' }]}
      onSelect={(value) => {
        const type: MenuNodeType = value === 'page' ? 'page' : 'group'
        form.setValue('type', type)
        if (type === 'group') form.setValue('routeId', '')
        onChange(type)
      }} />
  )
}
