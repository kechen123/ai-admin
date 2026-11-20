import { useRef, useState } from 'react'
import type { RefObject } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Banner, Modal, Toast } from '@douyinfe/semi-ui-19'

interface Confirmation {
  title: string
  description: string
  label: string
  danger?: boolean
  run: () => Promise<string>
}

export function restoreDirectoryFocus(opener: HTMLElement | null, fallback: HTMLElement | null) {
  const target = opener?.isConnected && !opener.matches(':disabled') ? opener : fallback?.querySelector('button')
  target?.focus({ preventScroll: true })
}

export function useDirectoryConfirmation(fallback: RefObject<HTMLDivElement | null>) {
  const [confirm, setConfirm] = useState<{ action: Confirmation; shown: boolean }>()
  const opener = useRef<HTMLElement | null>(null)
  const mutation = useMutation({
    mutationFn: (action: Confirmation) => action.run(),
    onSuccess: (message) => {
      close()
      Toast.success(message)
    },
  })

  function close() {
    setConfirm((current) => current && { ...current, shown: false })
  }

  function ask(button: HTMLElement, action: Confirmation) {
    opener.current = button
    mutation.reset()
    setConfirm({ action, shown: true })
  }

  const action = confirm?.action
  const dialog = (
    <Modal title={action?.title} visible={confirm?.shown ?? false} okText={action?.label}
      okButtonProps={{ type: action?.danger ? 'danger' : 'primary', theme: 'solid' }}
      confirmLoading={mutation.isPending} cancelButtonProps={{ disabled: mutation.isPending }}
      closeOnEsc={!mutation.isPending} closable={!mutation.isPending} maskClosable={false}
      onCancel={close}
      onOk={() => {
        if (action && !mutation.isPending) mutation.mutate(action)
      }}
      afterClose={() => restoreDirectoryFocus(opener.current, fallback.current)}>
      <p>{action?.description}</p>
      {mutation.error ? <Banner type="danger" closeIcon={null} description={mutation.error.message} /> : null}
    </Modal>
  )

  return { ask, dialog }
}
