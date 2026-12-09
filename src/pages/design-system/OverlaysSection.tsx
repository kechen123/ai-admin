import { useRef, useState } from 'react'
import type { MouseEvent, RefObject } from 'react'
import { Button, Dropdown, Modal, Popconfirm, Popover, Toast, Tooltip } from '@douyinfe/semi-ui-19'
import { ChevronDown } from 'lucide-react'
import { DemoDrawer } from './DemoDrawer'

export function OverlaysSection() {
  const [modalVisible, setModalVisible] = useState(false)
  const [drawerVisible, setDrawerVisible] = useState(false)
  const modalOpenerRef = useRef<HTMLElement | null>(null)
  const drawerOpenerRef = useRef<HTMLElement | null>(null)

  const restoreFocusTo = (ref: RefObject<HTMLElement | null>) => {
    ref.current?.focus()
  }

  return (
    <section className="ds-section" aria-labelledby="ds-overlays-title">
      <h2 className="ds-section__title" id="ds-overlays-title">
        浮层
      </h2>
      <div className="ds-row">
        <Button
          onClick={(event: MouseEvent) => {
            modalOpenerRef.current = event.currentTarget as HTMLElement
            setModalVisible(true)
          }}
        >
          打开弹窗
        </Button>
        <Button
          onClick={(event: MouseEvent) => {
            drawerOpenerRef.current = event.currentTarget as HTMLElement
            setDrawerVisible(true)
          }}
        >
          打开抽屉
        </Button>
        <Dropdown trigger="click" position="bottomLeft" render={(
          <Dropdown.Menu>
            <Dropdown.Item onClick={() => Toast.info('已查看详情（演示）')}>查看详情</Dropdown.Item>
            <Dropdown.Item onClick={() => Toast.info('示例记录编号：DEMO-001')}>查看记录编号</Dropdown.Item>
          </Dropdown.Menu>
        )}>
          <Button icon={<ChevronDown size={14} aria-hidden="true" />} iconPosition="right">更多操作</Button>
        </Dropdown>
        <Popconfirm title="移除这条示例记录？" okText="移除" cancelText="取消" okType="danger"
          onConfirm={() => { Toast.success('已移除示例记录（演示）') }}>
          <Button type="danger" theme="borderless">气泡确认</Button>
        </Popconfirm>
        <Popover trigger="click" position="bottom" content={(
          <p className="ds-popover-copy">业务列表的筛选条件会保留在页面地址中，刷新后可恢复。</p>
        )}>
          <Button>查看筛选说明</Button>
        </Popover>
        <Tooltip content="刷新当前组件示例">
          <Button onClick={() => Toast.success('已刷新（演示）')}>刷新示例</Button>
        </Tooltip>
      </div>
      <p className="ds-note">
        需要确认后才继续的短流程用弹窗；查看或编辑单条记录的详情用抽屉。关闭后焦点回到触发按钮。
      </p>

      <Modal
        title="演示弹窗"
        visible={modalVisible}
        okText="确认"
        cancelText="取消"
        onOk={() => {
          Toast.success('已确认（演示）')
          setModalVisible(false)
          restoreFocusTo(modalOpenerRef)
        }}
        onCancel={() => {
          setModalVisible(false)
          restoreFocusTo(modalOpenerRef)
        }}
      >
        <p>这是一个演示弹窗。确认、取消和右上角关闭按钮都会关闭弹窗。</p>
        <p>也可以按 Esc 关闭，关闭后焦点会回到「打开弹窗」按钮。</p>
      </Modal>

      <DemoDrawer
        title="演示抽屉"
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
        openerRef={drawerOpenerRef}
      >
        <p>这是一个演示抽屉，适合承载单条记录的详情或轻量编辑表单。</p>
        <p>关闭后焦点会回到「打开抽屉」按钮。</p>
      </DemoDrawer>
    </section>
  )
}
