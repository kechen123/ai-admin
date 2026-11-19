import { useEffect, useRef } from 'react'
import type { ReactNode, RefObject } from 'react'
import { Button, SideSheet } from '@douyinfe/semi-ui-19'

interface DemoDrawerProps {
  title: string
  visible: boolean
  onClose: () => void
  openerRef: RefObject<HTMLElement | null>
  children: ReactNode
}

export function DemoDrawer({ title, visible, onClose, openerRef, children }: DemoDrawerProps) {
  const footerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!visible) {
      return
    }

    // 等待 Semi 将浮层挂到页面，再把焦点移到关闭按钮。
    const frame = requestAnimationFrame(() => {
      footerRef.current?.querySelector('button')?.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(frame)
  }, [visible])

  return (
    <SideSheet
      title={title}
      aria-label={title}
      visible={visible}
      width="min(420px, 100vw)"
      closeOnEsc
      onCancel={onClose}
      afterVisibleChange={(isVisible) => {
        if (!isVisible) {
          openerRef.current?.focus()
        }
      }}
      footer={
        <div ref={footerRef}>
          <Button onClick={onClose}>关闭</Button>
        </div>
      }
    >
      {children}
    </SideSheet>
  )
}
