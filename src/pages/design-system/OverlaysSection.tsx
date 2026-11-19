import { useRef, useState } from 'react'
import type { MouseEvent, RefObject } from 'react'
import { Button, Modal, Toast } from '@douyinfe/semi-ui-19'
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
