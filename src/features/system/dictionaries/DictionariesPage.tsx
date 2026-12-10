import { useRef, useState } from 'react'
import { Button, Table } from '@douyinfe/semi-ui-19'
import type { ColumnProps } from '@douyinfe/semi-ui-19/lib/es/table'
import { DirectoryViewSettings } from '@/shared/directory/DirectoryViewSettings'
import { readViewQuery, saveViewQuery } from '@/shared/directory/directoryViewPreference'
import { useDirectoryColumnView } from '@/shared/directory/useDirectoryColumnView'
import { DirectorySortSelect } from '@/shared/directory/DirectorySortSelect'
import { useAuth } from '@/app/auth/authContext'
import { useDirectoryConfirmation } from '@/shared/directory/DirectoryConfirmation'
import { restoreDirectoryFocus } from '@/shared/directory/directoryFocus'
import { useDirectoryEditor } from '@/shared/directory/useDirectoryEditor'
import { DirectoryDate, DirectoryStatus } from '@/shared/directory/DirectoryCells'
import { DirectoryEmpty, DirectoryTable } from '@/shared/directory/DirectoryTable'
import { DirectoryFilterBar } from '@/shared/directory/DirectoryFilters'
import { DirectoryHeader } from '@/shared/directory/DirectoryHeader'
import { RowActions } from '@/shared/directory/DirectoryRowActions'
import { useDirectoryList } from '@/shared/directory/useDirectoryList'
import { DictionaryEditor } from './DictionaryEditor'
import { DictionaryItemsDrawer } from './DictionaryItemsDrawer'
import { deleteDictionaryType, fetchDictionaryTypes, saveDictionaryType, updateDictionaryTypeStatus } from './dictionariesApi'
import { dictionaryStatusLabels } from './dictionaryModel'
import type { DictionaryTypeFields, DictionaryTypeRow, ManagedDictionaryType } from './dictionaryModel'
import './dictionaries.css'

const optionalColumns = { code: '类型编码', itemCount: '字典项数', updatedAt: '更新时间' }
const sortOptions = [
  { value: 'name:asc', label: '类型名称升序' },
  { value: 'name:desc', label: '类型名称降序' },
  { value: 'itemCount:desc', label: '字典项数从多到少' },
  { value: 'itemCount:asc', label: '字典项数从少到多' },
]

export function DictionariesPage() {
  const addRef = useRef<HTMLDivElement>(null)
  const { can, user } = useAuth()
  const { query, list, update, readCurrentQuery, refresh } = useDirectoryList('demo-dictionaries', fetchDictionaryTypes, dictionaryStatusLabels)
  const editor = useDirectoryEditor<ManagedDictionaryType, DictionaryTypeFields>('字典类型', saveDictionaryType, refresh, addRef)
  const confirmation = useDirectoryConfirmation(addRef)
  const [items, setItems] = useState<{ type?: DictionaryTypeRow; shown: boolean }>()
  const itemsOpener = useRef<HTMLElement | null>(null)

  function toggleStatus(button: HTMLElement, type: DictionaryTypeRow) {
    const disabling = type.status === 'active'
    confirmation.ask(button, {
      title: `${disabling ? '停用' : '启用'}字典类型「${type.name}」`,
      label: disabling ? '停用' : '启用',
      danger: disabling,
      description: disabling ? '停用后消费查询不再返回该类型的条目。' : '启用后消费查询恢复返回该类型的条目。',
      run: async () => {
        await updateDictionaryTypeStatus(type.id, disabling ? 'inactive' : 'active')
        await refresh()
        return disabling ? '已停用字典类型' : '已启用字典类型'
      },
    })
  }

  const tableView = useDirectoryColumnView('dictionary', user?.id, optionalColumns)
  const allColumns: ColumnProps<DictionaryTypeRow>[] = [
    { title: '类型名称', dataIndex: 'name', width: 140, ellipsis: { showTitle: true } },
    { title: '类型编码', dataIndex: 'code', width: 140, ellipsis: { showTitle: true } },
    {
      title: '字典项数', dataIndex: 'itemCount', width: 90, align: 'right',
      render: (itemCount: number) => <span className="directory-table__number">{itemCount}</span>,
    },
    {
      title: '状态', dataIndex: 'status', width: 76,
      render: (status: DictionaryTypeRow['status']) =>
        <DirectoryStatus active={status === 'active'}>{dictionaryStatusLabels[status]}</DirectoryStatus>,
    },
    {
      title: '更新时间', dataIndex: 'updatedAt', width: 156,
      render: (value: string) => <DirectoryDate value={value} />,
    },
    {
      title: '操作', key: 'actions', width: 260,
      render: (_value, type) => (
        <RowActions name={type.name} disabled={list.isPlaceholderData}
          extra={(
            <>
              <Button theme="borderless" aria-label={`管理字典项 ${type.name}`} disabled={list.isPlaceholderData}
                onClick={(event) => {
                  itemsOpener.current = event.currentTarget
                  setItems({ type, shown: true })
                }}>字典项</Button>
              {can('dictionaries:update') ? (
                <Button theme="borderless" type={type.status === 'active' ? 'danger' : 'tertiary'}
                  aria-label={`${type.status === 'active' ? '停用' : '启用'} ${type.name}`}
                  disabled={list.isPlaceholderData}
                  onClick={(event) => toggleStatus(event.currentTarget, type)}>
                  {type.status === 'active' ? '停用' : '启用'}
                </Button>
              ) : null}
            </>
          )}
          onEdit={can('dictionaries:update') ? (button) => editor.open(button, type) : undefined}
          onDelete={can('dictionaries:delete') ? (button) => confirmation.ask(button, {
            title: '删除字典类型', label: '删除', danger: true,
            description: `确定删除「${type.name}」吗？类型下仍有字典项时将无法删除。`,
            run: async () => {
              await deleteDictionaryType(type.id)
              await refresh()
              return '已删除字典类型'
            },
          }) : undefined} />
      ),
    },
  ]
  const { columns, sticky } = tableView.fitColumns(allColumns)

  return (
    <>
      <DirectoryHeader entity="字典类型" addRef={addRef}
        tools={user ? <DirectoryViewSettings entity="字典类型" columns={optionalColumns} preferences={tableView.preferences}
          getCurrentQuery={() => saveViewQuery(readCurrentQuery())}
          onApply={(view) => update(readViewQuery(view.query, dictionaryStatusLabels))} /> : null}
        onAdd={can('dictionaries:create') ? editor.open : undefined} />
      <DirectoryFilterBar entity="字典类型" keywordLabel="类型名称或编码" applied={query} showApplied
        statuses={dictionaryStatusLabels} onApply={(filters) => update({ ...filters, page: 1 })} />
      <DirectoryTable entity="字典类型" totalLabel="个类型" total={list.isError ? undefined : list.data?.total}
        sectionRef={tableView.sectionRef} sticky={sticky} compactRows={tableView.preferences.compact}
        toolbar={<DirectorySortSelect entity="字典类型" query={query} options={sortOptions}
          onChange={(sort) => update({ ...sort, page: 1 })} />}
        query={query} busy={list.isFetching} onPage={(page) => update({ page })}
        onPageSize={(pageSize) => update({ page: 1, pageSize })}>
        <Table className={tableView.narrow ? 'directory-grid--narrow' : undefined} rowKey="id" size="small" columns={columns}
          dataSource={list.isError ? [] : (list.data?.rows ?? [])} pagination={false}
          empty={<DirectoryEmpty entity="字典类型" error={list.isError} loading={list.isPending}
            filtered={Boolean(query.keyword || query.status !== 'all')} onClear={() => update({ keyword: '', status: 'all', page: 1 })}
            onRetry={() => void list.refetch()} />} />
      </DirectoryTable>
      <DictionaryEditor dictionaryType={editor.row} {...editor.editorProps} />
      <DictionaryItemsDrawer type={items?.type} visible={items?.shown ?? false}
        onClose={() => setItems((current) => current && { ...current, shown: false })}
        onAfterClose={() => restoreDirectoryFocus(itemsOpener.current, addRef.current)} />
      {confirmation.dialog}
    </>
  )
}
