import { useRef, useState } from 'react'
import { Button, Input, Select, SideSheet, Table, Tag } from '@douyinfe/semi-ui-19'
import type { ColumnProps } from '@douyinfe/semi-ui-19/lib/es/table'
import { restoreDirectoryFocus } from '../../directory/DirectoryConfirmation'
import {
  DirectoryDate, DirectoryEmpty, DirectoryHeader, DirectoryPage, DirectoryStatus,
  DirectoryTable, RowActions,
} from '../../directory/DirectoryList'
import { useDirectoryList } from '../../directory/useDirectoryList'
import {
  fetchOperationLogs, logConditions, operationActionLabels, operationActionOptions,
} from './logsApi'
import type { OperationLog } from './logsApi'
import './logs.css'

const actionStatuses = Object.fromEntries(Object.entries(operationActionLabels)) as Record<string, string>
const resultLabels = { success: '成功', failure: '失败' } as const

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
          <dt>时间</dt><dd><DirectoryDate value={log.at} /></dd>
          <dt>结果</dt>
          <dd><DirectoryStatus active={log.result === 'success'}>{resultLabels[log.result]}</DirectoryStatus></dd>
          <dt>描述</dt><dd>{log.detail || '—'}</dd>
        </dl>
      ) : null}
    </SideSheet>
  )
}

function LogsDirectory() {
  const { query, list, update } = useDirectoryList('demo-logs', fetchOperationLogs, actionStatuses, logConditions)
  const [detail, setDetail] = useState<{ log?: OperationLog; shown: boolean }>()
  const detailOpener = useRef<HTMLElement | null>(null)
  // 只读页面的空引用占位（浮层关闭后的焦点回退锚点）
  const anchorRef = useRef<HTMLDivElement>(null)
  const appliedKey = JSON.stringify([query.keyword, query.status, query.from, query.to])
  const [draft, setDraft] = useState({
    key: appliedKey, keyword: query.keyword, action: query.status, from: query.from, to: query.to,
  })
  if (draft.key !== appliedKey) {
    setDraft({ key: appliedKey, keyword: query.keyword, action: query.status, from: query.from, to: query.to })
  }

  const columns: ColumnProps<OperationLog>[] = [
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
      render: (value: string) => <DirectoryDate value={value} />,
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

  return (
    <>
      <DirectoryHeader entity="日志" addRef={anchorRef} />
      <form className="logs-filters" aria-label="日志筛选" onSubmit={(event) => {
        event.preventDefault()
        update({
          keyword: draft.keyword.trim(),
          status: draft.action,
          from: draft.from.trim(),
          to: draft.to.trim(),
          page: 1,
        })
      }}>
        <Input className="logs-filters__keyword" aria-label="操作人、对象或描述"
          placeholder="搜索操作人、对象或描述" showClear value={draft.keyword}
          onChange={(value) => setDraft((current) => ({ ...current, keyword: value }))} />
        <span className="logs-filters__label" id="logs-action-label">操作类型</span>
        <Select className="logs-filters__select" aria-labelledby="logs-action-label"
          value={draft.action}
          onSelect={(value) => setDraft((current) => ({ ...current, action: String(value) }))}
          optionList={[{ value: 'all', label: '全部操作' }, ...operationActionOptions]} />
        <Input aria-label="开始日期" placeholder="开始日期（如 2026-11-01）" showClear value={draft.from}
          onChange={(value) => setDraft((current) => ({ ...current, from: value }))} />
        <Input aria-label="结束日期" placeholder="结束日期（如 2026-11-30）" showClear value={draft.to}
          onChange={(value) => setDraft((current) => ({ ...current, to: value }))} />
        <Button htmlType="submit" theme="outline">搜索</Button>
        <Button type="tertiary" theme="borderless" onClick={() => {
          setDraft({ key: appliedKey, keyword: '', action: 'all', from: '', to: '' })
          update({ keyword: '', status: 'all', from: '', to: '', page: 1 })
        }}>重置</Button>
      </form>
      <DirectoryTable entity="日志" totalLabel="条记录" total={list.isError ? 0 : (list.data?.total ?? 0)}
        query={query} busy={list.isFetching} onPage={(page) => update({ page })}
        onPageSize={(pageSize) => update({ page: 1, pageSize })}>
        <Table className="logs-table__grid" rowKey="id" size="small" columns={columns}
          dataSource={list.isError ? [] : (list.data?.rows ?? [])} pagination={false}
          loading={list.isFetching} empty={<DirectoryEmpty entity="日志" error={list.isError}
            filtered={Boolean(query.keyword || query.status !== 'all' || query.from || query.to)}
            onRetry={() => void list.refetch()} />} />
      </DirectoryTable>
      <LogDetailDrawer log={detail?.shown ? detail.log : undefined}
        onClose={() => setDetail((current) => current && { ...current, shown: false })}
        onAfterClose={() => restoreDirectoryFocus(detailOpener.current, anchorRef.current)} />
    </>
  )
}

export function OperationLogsPage() {
  return <DirectoryPage entity="日志"><LogsDirectory /></DirectoryPage>
}
