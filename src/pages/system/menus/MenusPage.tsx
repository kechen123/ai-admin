import { useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Table, Tag } from '@douyinfe/semi-ui-19'
import type { ColumnProps } from '@douyinfe/semi-ui-19/lib/es/table'
import { useAuth } from '../../../app/authContext'
import { appRoutes } from '../../../app/routes'
import { useDirectoryConfirmation } from '../../directory/DirectoryConfirmation'
import { useDirectoryEditor } from '../../directory/useDirectoryEditor'
import {
  DirectoryDate, DirectoryEmpty, DirectoryFilterBar, DirectoryHeader, DirectoryPage, DirectoryStatus,
  DirectoryTable, RowActions,
} from '../../directory/DirectoryList'
import { useDirectoryList } from '../../directory/useDirectoryList'
import { MenuEditor } from './MenuEditor'
import {
  deleteMenu, fetchMenus, fetchMenuRows, menuNodeTypeLabels, menuPermissionOptions, saveMenu,
} from './menusApi'
import type { MenuFields, MenuRow } from './menusApi'
import './menus.css'

const visibleStatusLabels = { show: '显示', hidden: '隐藏' } as const

/** 路由标题映射（惰性计算，避免与路由注册表形成模块初始化环） */
function routeTitleOf(routeId: string | null) {
  if (!routeId) return null
  return appRoutes.find((route) => route.id === routeId)?.title ?? routeId
}

function MenuDirectory() {
  const addRef = useRef<HTMLDivElement>(null)
  const { can } = useAuth()
  const { query, list, update, refresh } = useDirectoryList('demo-menus', fetchMenuRows, visibleStatusLabels)
  const editor = useDirectoryEditor<MenuRow, MenuFields>('菜单', saveMenu, refresh, addRef)
  const confirmation = useDirectoryConfirmation(addRef)
  // 与列表 / 侧栏共享缓存前缀：保存后侧栏立即更新
  const menus = useQuery({
    queryKey: ['demo-menus', 'all'],
    queryFn: ({ signal }) => fetchMenus(signal),
    retry: false,
  })

  const columns: ColumnProps<MenuRow>[] = [
    { title: '菜单名称', dataIndex: 'name', width: 130, ellipsis: { showTitle: true } },
    {
      title: '类型', dataIndex: 'type', width: 90,
      render: (type: MenuRow['type']) => (
        <Tag color={type === 'group' ? 'blue' : 'cyan'}>{menuNodeTypeLabels[type]}</Tag>
      ),
    },
    {
      title: '路由', dataIndex: 'routeId', width: 110, ellipsis: { showTitle: true },
      render: (routeId: string | null) => {
        const title = routeTitleOf(routeId)
        return <span title={routeId ? `${title}（${routeId}）` : '—'}>{title ?? '—'}</span>
      },
    },
    { title: '图标', dataIndex: 'icon', width: 120, ellipsis: { showTitle: true } },
    {
      title: '上级', dataIndex: 'parentName', width: 110, ellipsis: { showTitle: true },
      render: (parentName: string | null) => (
        <span title={parentName ?? '无上级菜单'}>{parentName ?? '无上级菜单'}</span>
      ),
    },
    {
      title: '排序值', dataIndex: 'sortOrder', width: 76, align: 'right',
      render: (sortOrder: number) => <span className="directory-table__number">{sortOrder}</span>,
    },
    {
      title: '显示', dataIndex: 'visible', width: 76,
      render: (visible: boolean) => (
        <DirectoryStatus active={visible}>{visible ? '显示' : '隐藏'}</DirectoryStatus>
      ),
    },
    {
      title: '可见权限', dataIndex: 'permission', width: 170, ellipsis: { showTitle: true },
      render: (permission: string | null) => {
        const label = menuPermissionOptions.find((option) => option.value === (permission ?? ''))?.label ?? '不限（登录即可见）'
        return <span title={label}>{label}</span>
      },
    },
    {
      title: '更新时间', dataIndex: 'updatedAt', width: 156,
      render: (value: string) => <DirectoryDate value={value} />,
    },
    {
      title: '操作', key: 'actions', width: 126,
      render: (_value, menu) => (
        <RowActions name={menu.name} disabled={list.isPlaceholderData}
          onEdit={can('menus:update') ? (button) => editor.open(button, menu) : undefined}
          onDelete={can('menus:delete') ? (button) => confirmation.ask(button, {
            title: '删除菜单', label: '删除', danger: true,
            description: `确定删除「${menu.name}」吗？存在子项时需先调整子项。`,
            run: async () => {
              await deleteMenu(menu.id)
              await refresh()
              return '已删除菜单'
            },
          }) : undefined} />
      ),
    },
  ]

  return (
    <>
      <DirectoryHeader entity="菜单" addRef={addRef}
        onAdd={can('menus:create') ? editor.open : undefined} />
      <DirectoryFilterBar entity="菜单" keywordLabel="菜单名称或路由" applied={query}
        statuses={visibleStatusLabels} onApply={(filters) => update({ ...filters, page: 1 })} />
      <DirectoryTable entity="菜单" totalLabel="个菜单" total={list.isError ? 0 : (list.data?.total ?? 0)}
        query={query} busy={list.isFetching} onPage={(page) => update({ page })}
        onPageSize={(pageSize) => update({ page: 1, pageSize })}>
        <Table className="menus-table__grid" rowKey="id" size="small" columns={columns}
          dataSource={list.isError ? [] : (list.data?.rows ?? [])} pagination={false}
          loading={list.isFetching} empty={<DirectoryEmpty entity="菜单" error={list.isError}
            filtered={Boolean(query.keyword || query.status !== 'all')} onRetry={() => void list.refetch()} />} />
      </DirectoryTable>
      <MenuEditor menu={editor.row} menus={menus.data?.menus ?? []} {...editor.editorProps} />
      {confirmation.dialog}
    </>
  )
}

export function MenusPage() {
  return <DirectoryPage entity="菜单"><MenuDirectory /></DirectoryPage>
}
