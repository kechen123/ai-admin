import { useRef, useState } from 'react'
import { Banner, Button, Input, Select, SideSheet, Table, Tag } from '@douyinfe/semi-ui-19'
import { Search } from 'lucide-react'
import type { ColumnProps } from '@douyinfe/semi-ui-19/lib/es/table'
import { DirectoryViewSettings } from '@/shared/directory/DirectoryViewSettings'
import { readViewQuery, saveViewQuery } from '@/shared/directory/directoryViewPreference'
import { useDirectoryColumnView } from '@/shared/directory/useDirectoryColumnView'
import { DirectorySortSelect } from '@/shared/directory/DirectorySortSelect'
import { useAuth } from '@/app/auth/authContext'
import type { ListQuery } from '@/shared/query/listQuery'
import { restoreDirectoryFocus } from '@/shared/directory/directoryFocus'
import { DirectoryAppliedFilters } from '@/shared/directory/DirectoryFilters'
import { DirectoryEmpty, DirectoryTable } from '@/shared/directory/DirectoryTable'
import { DirectoryHeader } from '@/shared/directory/DirectoryHeader'
import { DirectoryStatus } from '@/shared/directory/DirectoryCells'
import { RowActions } from '@/shared/directory/DirectoryRowActions'
import { useDirectoryList } from '@/shared/directory/useDirectoryList'
import { fetchOperationLogs } from './logsApi'
import { formatLogDate, logConditions, operationActionLabels, operationActionOptions, validateLogRange } from './logModel'
import type { LogConditions, OperationLog } from './logModel'
import './logs.css'

const optionalColumns = { module: '模块', target: '对象', at: '时间', detail: '描述' }
const sortOptions = [
  { value: 'operator:asc', label: '操作人升序' },
  { value: 'operator:desc', label: '操作人降序' },
]

const actionStatuses = Object.fromEntries(Object.entries(operationActionLabels)) as Record<string, string>
const resultLabels = { success: '成功', failure: '失败' } as const

type LogFilters = Pick<ListQuery, 'keyword' | 'status'> & LogConditions

function logFilterKey({ keyword, status, from, to }: LogFilters) {
  return JSON.stringify([keyword, status, from, to])
}

function LogDetailDrawer({ log, onClose, onAfterClose }: {
  log?: OperationLog
  onClose: () => void
  onAfterClose: () => void
}) {
  return (
    <SideSheet title="日志详情" aria-label="日志详情" visible={Boolean(log)}
      width="min(440px, 100vw)" closeOnEsc closable maskClosable={false} onCancel={onClose}
      afterVisibleChange={(shown) => { if (!shown) onAfterClose() }}>
      {log ? (
        <dl className="logs-detail">
          <dt>操作人</dt><dd>{log.operator}</dd>
          <dt>模块</dt><dd>{log.module}</dd>
          <dt>操作类型</dt><dd>{operationActionLabels[log.action]}</dd>
          <dt>对象</dt><dd>{log.target || '—'}</dd>
          <dt>时间</dt><dd><span className="directory-table__number">{formatLogDate(log.at)}</span></dd>
          <dt>结果</dt>
          <dd><DirectoryStatus active={log.result === 'success'}>{resultLabels[log.result]}</DirectoryStatus></dd>
          <dt>描述</dt><dd>{log.detail || '—'}</dd>
        </dl>
      ) : null}
    </SideSheet>
  )
}

export function OperationLogsPage() {
  const { user } = useAuth()
  const { query, list, update, readCurrentQuery } = useDirectoryList('demo-logs', fetchOperationLogs, actionStatuses, logConditions)
  const [detail, setDetail] = useState<{ log?: OperationLog; shown: boolean }>()
  const detailOpener = useRef<HTMLElement | null>(null)
  // 只读页面的空引用占位（浮层关闭后的焦点回退锚点）
  const anchorRef = useRef<HTMLDivElement>(null)
  const appliedFilters: LogFilters = { keyword: query.keyword, status: query.status, from: query.from, to: query.to }
  const appliedKey = logFilterKey(appliedFilters)
  const [draft, setDraft] = useState(appliedFilters)
  const [filterNavigation, setFilterNavigation] = useState({ appliedKey, submittedKey: appliedKey })
  const [rangeError, setRangeError] = useState<string | null>(null)
  if (filterNavigation.appliedKey !== appliedKey) {
    setFilterNavigation({ appliedKey, submittedKey: appliedKey })
    // 提交或重置的 URL 生效时保留随后输入的内容，浏览器前进后退则恢复 URL 条件。
    if (filterNavigation.submittedKey !== appliedKey) setDraft(appliedFilters)
  }

  function applyFilters(filters: LogFilters) {
    setDraft(filters)
    setFilterNavigation({ appliedKey, submittedKey: logFilterKey(filters) })
    update({ ...filters, page: 1 })
  }

  function resetFilters() {
    setRangeError(null)
    applyFilters({ keyword: '', status: 'all', from: '', to: '' })
  }

  const activeFilters = [
    { key: 'keyword', label: query.keyword && `关键词：${query.keyword}`, value: '' },
    { key: 'status', label: actionStatuses[query.status], value: 'all' },
    { key: 'from', label: query.from && `开始日期：${query.from}`, value: '' },
    { key: 'to', label: query.to && `结束日期：${query.to}`, value: '' },
  ].flatMap(({ key, label, value }) => label ? [{ key, label, onRemove: () => {
    setRangeError(null)
    applyFilters({ ...appliedFilters, [key]: value })
  } }] : [])

  const tableView = useDirectoryColumnView('log', user?.id, optionalColumns)
  const allColumns: ColumnProps<OperationLog>[] = [
    { title: '操作人', dataIndex: 'operator', width: 100, ellipsis: { showTitle: true } },
    { title: '模块', dataIndex: 'module', width: 90, ellipsis: { showTitle: true } },
    {
      title: '操作类型', dataIndex: 'action', width: 110,
      render: (action: OperationLog['action']) => <Tag color="cyan">{operationActionLabels[action]}</Tag>,
    },
    { title: '对象', dataIndex: 'target', width: 150, ellipsis: { showTitle: true },
      render: (target: string) => <span title={target || '—'}>{target || '—'}</span> },
    {
      title: '结果', dataIndex: 'result', width: 76,
      render: (result: OperationLog['result']) =>
        <DirectoryStatus active={result === 'success'}>{resultLabels[result]}</DirectoryStatus>,
    },
    {
      title: '时间', dataIndex: 'at', width: 160,
      render: (value: string) => <span className="directory-table__number">{formatLogDate(value)}</span>,
    },
    {
      title: '描述', dataIndex: 'detail', ellipsis: { showTitle: true },
      render: (detail: string) => <span title={detail || '—'}>{detail || '—'}</span>,
    },
    {
      title: '操作', key: 'actions', width: 80,
      render: (_value, log) => (
        <RowActions name={operationActionLabels[log.action]} disabled={list.isPlaceholderData}
          extra={(
            <Button theme="borderless" aria-label={`查看日志详情 ${log.id}`} disabled={list.isPlaceholderData}
              onClick={(event) => {
                detailOpener.current = event.currentTarget
                setDetail({ log, shown: true })
              }}>详情</Button>
          )} />
      ),
    },
  ]
  const { columns, sticky } = tableView.fitColumns(allColumns)

  return (
    <>
      <DirectoryHeader entity="日志" addRef={anchorRef}
        tools={user ? <DirectoryViewSettings entity="日志" columns={optionalColumns} preferences={tableView.preferences}
          getCurrentQuery={() => saveViewQuery(readCurrentQuery())}
          onApply={(view) => update(readViewQuery(view.query, actionStatuses, logConditions))} /> : null} />
      <form className="directory-filters" aria-label="日志筛选" onSubmit={(event) => {
        event.preventDefault()
        const from = draft.from.trim()
        const to = draft.to.trim()
        // 校验起止日期：格式、真实日期与先后顺序
        const error = validateLogRange(from, to)
        setRangeError(error)
        if (error) return
        applyFilters({ ...draft, keyword: draft.keyword.trim(), from, to })
      }}>
        <Input className="directory-filters__keyword" aria-label="操作人、对象或描述"
          placeholder="搜索操作人、对象或描述" prefix={<Search size={15} aria-hidden="true" />} showClear value={draft.keyword}
          onChange={(value) => setDraft((current) => ({ ...current, keyword: value }))} />
        <span className="logs-filters__label" id="logs-action-label">操作类型</span>
        <Select className="logs-filters__select" aria-labelledby="logs-action-label"
          value={draft.status}
          onSelect={(value) => setDraft((current) => ({ ...current, status: String(value) }))}
          optionList={[{ value: 'all', label: '全部操作' }, ...operationActionOptions]} />
        <Input className="logs-filters__date" aria-label="开始日期" placeholder="开始日期（如 2026-11-01）" showClear value={draft.from}
          onChange={(value) => setDraft((current) => ({ ...current, from: value }))} />
        <Input className="logs-filters__date" aria-label="结束日期" placeholder="结束日期（如 2026-11-30）" showClear value={draft.to}
          onChange={(value) => setDraft((current) => ({ ...current, to: value }))} />
        <Button htmlType="submit" theme="outline">搜索</Button>
        <Button type="tertiary" theme="borderless" onClick={resetFilters}>重置</Button>
        {rangeError ? (
          <Banner className="logs-filters__error" type="danger" closeIcon={null} description={rangeError} />
        ) : null}
        <DirectoryAppliedFilters filters={activeFilters} />
      </form>
      <DirectoryTable entity="日志" totalLabel="条记录" total={list.isError ? undefined : list.data?.total}
        sectionRef={tableView.sectionRef} sticky={sticky} compactRows={tableView.preferences.compact}
        toolbar={<DirectorySortSelect entity="日志" query={query} options={sortOptions} dateLabels={['最新日志', '最早日志']}
          onChange={(sort) => update({ ...sort, page: 1 })} />}
        query={query} busy={list.isFetching} onPage={(page) => update({ page })}
        onPageSize={(pageSize) => update({ page: 1, pageSize })}>
        <Table className={tableView.narrow ? 'directory-grid--narrow' : undefined} rowKey="id" size="small" columns={columns}
          dataSource={list.isError ? [] : (list.data?.rows ?? [])} pagination={false}
          empty={<DirectoryEmpty entity="日志" error={list.isError} loading={list.isPending}
            filtered={Boolean(query.keyword || query.status !== 'all' || query.from || query.to)}
            onClear={() => resetFilters()}
            onRetry={() => void list.refetch()} />} />
      </DirectoryTable>
      <LogDetailDrawer log={detail?.shown ? detail.log : undefined}
        onClose={() => setDetail((current) => current && { ...current, shown: false })}
        onAfterClose={() => restoreDirectoryFocus(detailOpener.current, anchorRef.current)} />
    </>
  )
}
