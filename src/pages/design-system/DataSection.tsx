import { useEffect, useRef, useState } from 'react'
import { Banner, Button, Empty, Input, Select, Table, Tag } from '@douyinfe/semi-ui-19'
import type { ColumnProps } from '@douyinfe/semi-ui-19/lib/es/table'
import type { DemoRecord, DemoRecordStatus, DemoScenario } from '../../mocks/demoData'
import { demoScenarioLabels, demoStatusLabels } from '../../mocks/demoData'
import { isDemoDataEnabled, startDemoMocking } from '../../mocks'
import { DemoDrawer } from './DemoDrawer'
import { filterRecords } from './filterRecords'
import { useDemoRecords } from './useDemoRecords'
import './design-system.css'

const statusTagColors: Record<DemoRecordStatus, 'green' | 'grey' | 'orange'> = {
  active: 'green',
  inactive: 'grey',
  pending: 'orange',
}

const statusFilterOptions = [
  { value: 'all', label: '全部状态' },
  { value: 'active', label: '启用' },
  { value: 'inactive', label: '停用' },
  { value: 'pending', label: '待审核' },
]

const scenarioOptions = (Object.keys(demoScenarioLabels) as DemoScenario[]).map((value) => ({
  value,
  label: demoScenarioLabels[value],
}))

function DemoTable() {
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState<DemoRecordStatus | 'all'>('all')
  const [scenario, setScenario] = useState<DemoScenario>('normal')
  const [detailRecord, setDetailRecord] = useState<DemoRecord | null>(null)
  const detailOpenerRef = useRef<HTMLButtonElement | null>(null)

  const { data, isLoading, isFetching, isError, refetch } = useDemoRecords(scenario)
  const records = data ?? []
  const filteredRecords = filterRecords(records, { keyword, status })

  const columns: ColumnProps<DemoRecord>[] = [
    { title: '编号', dataIndex: 'id', width: 140 },
    { title: '名称', dataIndex: 'name', width: 150 },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (value: DemoRecordStatus) => (
        <Tag color={statusTagColors[value]}>{demoStatusLabels[value]}</Tag>
      ),
    },
    { title: '负责人', dataIndex: 'owner', width: 110 },
    { title: '更新时间', dataIndex: 'updatedAt', width: 150 },
    {
      title: '操作',
      width: 90,
      render: (_value, record) => (
        <Button
          theme="borderless"
          onClick={(event) => {
            detailOpenerRef.current = event.currentTarget
            setDetailRecord(record)
          }}
        >
          详情
        </Button>
      ),
    },
  ]

  const clearFilters = () => {
    setKeyword('')
    setStatus('all')
  }

  const emptyNode = isError ? (
    <div className="ds-table-empty">
      <p>示例请求失败，无法加载演示数据。</p>
      <Button type="primary" theme="solid" loading={isFetching} onClick={() => void refetch()}>
        重试
      </Button>
    </div>
  ) : records.length === 0 ? (
    <Empty description="暂无数据" />
  ) : (
    <Empty description="无匹配记录，请调整筛选条件" />
  )

  return (
    <>
      <div className="ds-toolbar">
        <div className="ds-field">
          <label className="ds-field__label" htmlFor="ds-demo-keyword">
            关键字筛选
          </label>
          <Input
            id="ds-demo-keyword"
            placeholder="按名称、编号或负责人筛选"
            showClear
            value={keyword}
            onChange={setKeyword}
            style={{ width: 240 }}
          />
        </div>
        <div className="ds-field">
          <span className="ds-field__label" id="ds-demo-status-filter-label">
            状态筛选
          </span>
          <Select
            aria-labelledby="ds-demo-status-filter-label"
            value={status}
            onChange={(value) => setStatus(value as DemoRecordStatus | 'all')}
            optionList={statusFilterOptions}
            style={{ width: 140 }}
          />
        </div>
        <div className="ds-field">
          <span className="ds-field__label" id="ds-demo-scenario-label">
            演示请求场景
          </span>
          <Select
            aria-labelledby="ds-demo-scenario-label"
            value={scenario}
            onChange={(value) => setScenario(value as DemoScenario)}
            optionList={scenarioOptions}
            style={{ width: 140 }}
          />
        </div>
        <Button className="ds-toolbar__reset" onClick={clearFilters}>
          清空筛选
        </Button>
      </div>

      <div className="ds-table-wrap" aria-busy={isFetching}>
        <Table<DemoRecord>
          columns={columns}
          dataSource={filteredRecords}
          rowKey="id"
          loading={isLoading}
          empty={emptyNode}
          scroll={{ x: 790 }}
        />
      </div>

      <DemoDrawer
        title="记录详情"
        visible={detailRecord !== null}
        onClose={() => setDetailRecord(null)}
        openerRef={detailOpenerRef}
      >
        {detailRecord ? (
          <dl className="ds-drawer-list">
            <dt>编号</dt>
            <dd>{detailRecord.id}</dd>
            <dt>名称</dt>
            <dd>{detailRecord.name}</dd>
            <dt>状态</dt>
            <dd>
              <Tag color={statusTagColors[detailRecord.status]}>
                {demoStatusLabels[detailRecord.status]}
              </Tag>
            </dd>
            <dt>负责人</dt>
            <dd>{detailRecord.owner}</dd>
            <dt>更新时间</dt>
            <dd>{detailRecord.updatedAt}</dd>
            <dt>描述</dt>
            <dd>{detailRecord.description}</dd>
          </dl>
        ) : null}
      </DemoDrawer>
    </>
  )
}

function DemoData() {
  const [ready, setReady] = useState<boolean>()

  useEffect(() => {
    let active = true
    void startDemoMocking().then((started) => {
      if (active) {
        setReady(started)
      }
    })
    return () => {
      active = false
    }
  }, [])

  if (ready === undefined) {
    return (
      <p className="ds-note" role="status">
        正在启动演示数据服务…
      </p>
    )
  }

  if (!ready) {
    return (
      <Banner
        type="warning"
        className="ds-banner"
        closeIcon={null}
        description="演示数据服务启动失败。请检查浏览器是否允许注册 Service Worker，然后刷新页面。"
      />
    )
  }

  return <DemoTable />
}

export function DataSection() {
  return (
    <section className="ds-section" aria-labelledby="ds-data-title">
      <h2 className="ds-section__title" id="ds-data-title">
        数据展示
      </h2>
      <div className="ds-row">
        <Tag color="green">启用</Tag>
        <Tag color="grey">停用</Tag>
        <Tag color="orange">待审核</Tag>
      </div>
      <p className="ds-note">
        状态用文字标签表达含义，颜色仅作辅助；表格行操作放在行尾，查看详情用抽屉打开对应记录。
      </p>
      {isDemoDataEnabled ? (
        <DemoData />
      ) : (
        <Banner
          type="info"
          className="ds-banner"
          closeIcon={null}
          description="表格示例在演示模式中可用。请运行 npm run dev，或执行 npm run build:demo 后预览。"
        />
      )}
    </section>
  )
}
