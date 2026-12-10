import { useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Banner, Button, Form, Modal, SideSheet, Table, Toast } from '@douyinfe/semi-ui-19'
import type { FormApi } from '@douyinfe/semi-ui-19/lib/es/form'
import type { ColumnProps } from '@douyinfe/semi-ui-19/lib/es/table'
import { ApiError } from '@/shared/http/ApiError'
import { useAuth } from '@/app/auth/authContext'
import { useDirectoryConfirmation } from '@/shared/directory/DirectoryConfirmation'
import { DirectoryStatus } from '@/shared/directory/DirectoryCells'
import { RowActions } from '@/shared/directory/DirectoryRowActions'
import { textRule } from '@/shared/directory/directoryValidation'
import { deleteDictionaryItem, fetchDictionaryItems, saveDictionaryItem, updateDictionaryItemStatus } from './dictionariesApi'
import { dictionaryStatusLabels, validItemToken } from './dictionaryModel'
import type { DictionaryItemFields, ManagedDictionaryItem, ManagedDictionaryType } from './dictionaryModel'

const statusOptions = Object.entries(dictionaryStatusLabels).map(([value, label]) => ({ value, label }))

interface ItemValues {
  code: string
  name: string
  value: string
  sortOrder: string
  status: string
}

function normalize(values: ItemValues): Omit<DictionaryItemFields, 'typeId'> {
  return {
    code: values.code.trim(),
    name: values.name.trim(),
    value: values.value.trim(),
    sortOrder: Number(values.sortOrder),
    status: values.status as DictionaryItemFields['status'],
  }
}

/** 字典项表单（短流程弹窗）：编码、名称、值、排序、状态 */
function ItemFormModal({ typeId, item, open, onClose, onSaved }: {
  typeId: string
  item?: ManagedDictionaryItem
  open: boolean
  onClose: () => void
  onSaved: () => void
}) {
  const formId = 'dictionary-item-form'
  const formRef = useRef<FormApi<ItemValues>>(null)
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState<ApiError | null>(null)
  const initial: ItemValues = {
    code: item?.code ?? '',
    name: item?.name ?? '',
    value: item?.value ?? '',
    sortOrder: item ? String(item.sortOrder) : '',
    status: item?.status ?? 'active',
  }

  return (
    <Modal title={item ? '编辑字典项' : '新增字典项'} visible={open} width={440} destroyOnClose
      okText={item ? '保存修改' : '新增字典项'} okButtonProps={{ type: 'primary', theme: 'solid' }}
      confirmLoading={saving} cancelProps={{ disabled: saving }} maskClosable={false}
      onOk={() => formRef.current?.submitForm()}
      onCancel={() => { if (!saving) onClose() }}>
      {failure && !failure.field ? <Banner type="danger" closeIcon={null} description={failure.message} /> : null}
      <Form<ItemValues> id={formId} initValues={initial} disabled={saving}
        getFormApi={(api) => { formRef.current = api }}
        onSubmit={(values) => {
          if (saving) return
          setSaving(true)
          setFailure(null)
          void saveDictionaryItem({ ...normalize(values), typeId }, item?.id)
            .then(() => {
              Toast.success(item ? '已保存字典项修改' : '已新增字典项')
              onSaved()
              onClose()
            })
            .catch((error: unknown) => {
              if (error instanceof ApiError) {
                setFailure(error)
                if (error.field) formRef.current?.setError(error.field as keyof ItemValues, error.message)
              } else {
                setFailure(new ApiError('保存失败，请重试。'))
              }
            })
            .finally(() => setSaving(false))
        }}>
        <Form.Input field="code" label="项编码" placeholder="如 active"
          rules={[{ ...textRule('项编码须为 1–50 个非空白字符。', validItemToken), required: true }]} />
        <Form.Input field="name" label="项名称" placeholder="如 启用"
          rules={[{ ...textRule('项名称须为 1–50 个字符。', (value) => value.length >= 1 && value.length <= 50), required: true }]} />
        <Form.Input field="value" label="项值" placeholder="如 active"
          rules={[{ ...textRule('项值须为 1–50 个非空白字符。', validItemToken), required: true }]} />
        <Form.Input field="sortOrder" label="排序值" inputMode="numeric" placeholder="请输入排序值"
          rules={[{ ...textRule('请输入安全范围内的整数排序值。', (value) => /^-?\d+$/.test(value.trim()) && Number.isSafeInteger(Number(value.trim()))), required: true }]} />
        <Form.Select field="status" label="状态" optionList={statusOptions}
          rules={[{ required: true, message: '请选择状态' }]} />
      </Form>
    </Modal>
  )
}

interface DictionaryItemsDrawerProps {
  type?: ManagedDictionaryType
  visible: boolean
  onClose: () => void
  onAfterClose: () => void
}

/** 字典项管理抽屉：列表 + 新增 / 编辑 / 启停 / 删除（按 dictionaries:create / update / delete 收口） */
export function DictionaryItemsDrawer({ type, visible, onClose, onAfterClose }: DictionaryItemsDrawerProps) {
  const { can } = useAuth()
  const client = useQueryClient()
  const addRef = useRef<HTMLDivElement>(null)
  const typeId = type?.id ?? ''
  const items = useQuery({
    queryKey: ['demo-dictionaries', 'items', typeId],
    queryFn: ({ signal }) => fetchDictionaryItems(typeId, signal),
    enabled: visible && Boolean(typeId),
    retry: false,
  })
  const [editor, setEditor] = useState<{ item?: ManagedDictionaryItem; shown: boolean }>()
  const confirmation = useDirectoryConfirmation(addRef)

  /** 字典项变更后同时刷新管理列表（类型列表 / 本抽屉）与消费查询 */
  function refreshAll() {
    return client.invalidateQueries({ queryKey: ['demo-dictionaries'] })
  }

  function toggleStatus(button: HTMLElement, item: ManagedDictionaryItem) {
    const disabling = item.status === 'active'
    confirmation.ask(button, {
      title: `${disabling ? '停用' : '启用'}字典项「${item.name}」`,
      label: disabling ? '停用' : '启用',
      danger: disabling,
      description: disabling ? '停用后消费查询不再返回该条目。' : '启用后消费查询会重新返回该条目。',
      run: async () => {
        await updateDictionaryItemStatus(item.id, disabling ? 'inactive' : 'active')
        await refreshAll()
        return disabling ? '已停用字典项' : '已启用字典项'
      },
    })
  }

  const columns: ColumnProps<ManagedDictionaryItem>[] = [
    { title: '项编码', dataIndex: 'code', width: 110, ellipsis: { showTitle: true } },
    { title: '项名称', dataIndex: 'name', width: 110, ellipsis: { showTitle: true } },
    { title: '项值', dataIndex: 'value', width: 110, ellipsis: { showTitle: true } },
    {
      title: '排序值', dataIndex: 'sortOrder', width: 76, align: 'right',
      render: (sortOrder: number) => <span className="directory-table__number">{sortOrder}</span>,
    },
    {
      title: '状态', dataIndex: 'status', width: 76,
      render: (status: ManagedDictionaryItem['status']) =>
        <DirectoryStatus active={status === 'active'}>{dictionaryStatusLabels[status]}</DirectoryStatus>,
    },
    {
      title: '操作', key: 'actions', width: 200,
      render: (_value, item) => (
        <RowActions name={item.name} disabled={items.isFetching}
          extra={(
            can('dictionaries:update') ? (
              <Button theme="borderless" type={item.status === 'active' ? 'danger' : 'tertiary'}
                aria-label={`${item.status === 'active' ? '停用' : '启用'} ${item.name}`}
                onClick={(event) => toggleStatus(event.currentTarget, item)}>
                {item.status === 'active' ? '停用' : '启用'}
              </Button>
            ) : null
          )}
          onEdit={can('dictionaries:update') ? () => setEditor({ item, shown: true }) : undefined}
          onDelete={can('dictionaries:delete') ? (button) => confirmation.ask(button, {
            title: '删除字典项', label: '删除', danger: true,
            description: `确定删除「${item.name}」吗？这会移除此条字典项。`,
            run: async () => {
              await deleteDictionaryItem(item.id)
              await refreshAll()
              return '已删除字典项'
            },
          }) : undefined} />
      ),
    },
  ]

  return (
    <SideSheet title={type ? `「${type.name}」的字典项` : '字典项'}
      aria-label={type ? `${type.name}字典项` : '字典项'} visible={visible}
      width="min(640px, 100vw)" closeOnEsc closable maskClosable={false} onCancel={onClose}
      afterVisibleChange={(shown) => { if (!shown) onAfterClose() }}>
      <div className="dict-items__header">
        <div ref={addRef}>
          {can('dictionaries:create') ? (
            <Button type="primary" theme="solid" onClick={() => setEditor({ shown: true })}>新增字典项</Button>
          ) : null}
        </div>
      </div>
      {items.isError
        ? <Banner type="danger" closeIcon={null} description="字典项加载失败，请重试。" />
        : (
          <Table<ManagedDictionaryItem> rowKey="id" size="small" columns={columns} pagination={false}
            loading={items.isFetching} dataSource={items.data?.items ?? []}
            empty={<p className="dict-items__empty">暂无字典项。点击「新增字典项」添加。</p>} />
        )}
      <ItemFormModal typeId={typeId} item={editor?.item} open={editor?.shown ?? false}
        onClose={() => setEditor((current) => current && { ...current, shown: false })}
        onSaved={() => void refreshAll()} />
      {confirmation.dialog}
    </SideSheet>
  )
}
