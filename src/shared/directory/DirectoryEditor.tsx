import { useCallback, useEffect, useId, useRef, useState } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { useBlocker } from 'react-router-dom'
import { Banner, Button, Form, Modal, SideSheet, useFormApi } from '@douyinfe/semi-ui-19'
import type { FormApi } from '@douyinfe/semi-ui-19/lib/es/form'
import { ApiError } from '@/shared/http/ApiError'

type FormValues = Record<string, string | number | string[] | boolean>

/** 归一化结果比较：数组按内容比较（勾选组等数组字段），其余按引用比较 */
function sameValue(left: unknown, right: unknown) {
  if (Array.isArray(left) && Array.isArray(right)) {
    return left.length === right.length && left.every((value, index) => value === right[index])
  }
  return left === right
}

export interface EditorStateProps<Fields> {
  visible: boolean
  editing: boolean
  entity: string
  saving: boolean
  error: Error | null
  onSave: (fields: Fields) => void
  onClose: () => void
  onAfterClose: () => void
}

interface DirectoryEditorProps<Values extends FormValues, Fields extends object> extends EditorStateProps<Fields> {
  initial: Values
  normalize: (values: Values) => Fields
  /** 可选标题覆盖（如「配置权限」类编辑器）；缺省按新增 / 编辑 + 实体名生成 */
  title?: string
  width?: string
  inputPending?: boolean
  children: ReactNode
}

function DiscardDialog({ visible, onCancel, onDiscard, afterClose }: {
  visible: boolean
  onCancel: () => void
  onDiscard: () => void
  afterClose?: () => void
}) {
  return (
    <Modal title="放弃未保存的修改？" visible={visible} okText="放弃修改" cancelText="继续编辑"
      okButtonProps={{ type: 'danger', theme: 'solid' }} maskClosable={false}
      onCancel={onCancel} onOk={onDiscard} afterClose={afterClose}>
      <p>已填写的内容将丢失。</p>
    </Modal>
  )
}

// 只有正在编辑的抽屉才注册路由拦截，避免同一页面的多个编辑器争用。
function EditorNavigationGuard({ saving, onDiscard }: { saving: boolean; onDiscard: () => void }) {
  const blocker = useBlocker(true)

  useEffect(() => {
    function preventUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', preventUnload)
    return () => window.removeEventListener('beforeunload', preventUnload)
  }, [])

  if (blocker.state !== 'blocked') return null
  if (saving) {
    return <Modal title="正在保存修改" visible footer={null} onCancel={blocker.reset}>
      <p>保存完成后即可离开此页面。</p>
    </Modal>
  }
  return <DiscardDialog visible onCancel={blocker.reset} onDiscard={() => {
    onDiscard()
    blocker.proceed()
  }} />
}

export function DirectoryEditor<Values extends FormValues, Fields extends object>({
  visible, editing, entity, saving, error, initial, normalize, title: titleOverride, width = 'min(480px, 100vw)',
  onSave, onClose, onAfterClose, children, inputPending = false,
}: DirectoryEditorProps<Values, Fields>) {
  const formId = useId()
  const bodyRef = useRef<HTMLDivElement>(null)
  const formRef = useRef<FormApi<Values>>(null)
  const discardOpener = useRef<HTMLElement | null>(null)
  const [discard, setDiscard] = useState(false)
  const [dirty, setDirty] = useState(false)
  const title = titleOverride ?? `${editing ? '编辑' : '新增'}${entity}`
  const fieldError = error instanceof ApiError && error.field && Object.hasOwn(initial, error.field) ? error : null

  useEffect(() => {
    if (!visible) return
    const frame = requestAnimationFrame(() => bodyRef.current?.querySelector('input')?.focus({ preventScroll: true }))
    return () => cancelAnimationFrame(frame)
  }, [visible])

  const focusField = useCallback((field: string) => {
    formRef.current?.scrollToField(field)
    const label = bodyRef.current?.querySelector<HTMLLabelElement>(`label[for="${CSS.escape(field)}"]`)
    const control = label?.control ?? label?.closest('.semi-form-field')
      ?.querySelector<HTMLElement>('input, textarea, [role="combobox"]')
    control?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    const field = fieldError?.field
    if (!visible || !field) return
    formRef.current?.setError(field, fieldError.message)
    const frame = requestAnimationFrame(() => focusField(field))
    return () => cancelAnimationFrame(frame)
  }, [fieldError, focusField, visible])

  function requestClose() {
    if (saving || discard) return
    if (dirty) {
      discardOpener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      setDiscard(true)
    } else {
      onClose()
    }
  }

  return (
    <>
      <SideSheet title={title} aria-label={title} visible={visible} width={width}
        closeOnEsc={!saving && !discard} closable={!saving} maskClosable={false} onCancel={requestClose}
        afterVisibleChange={(shown) => {
          if (!shown) {
            setDirty(false)
            onAfterClose()
          }
        }}
        footer={
          <div className="directory-editor__actions">
            <Button disabled={saving} onClick={requestClose}>取消</Button>
            <Button type="primary" theme="solid" htmlType="submit" form={formId} loading={saving} disabled={saving || inputPending}>
              {editing ? '保存修改' : title}
            </Button>
          </div>
        }>
        <div ref={bodyRef} className="directory-editor">
          {error && !fieldError ? <Banner type="danger" closeIcon={null} description={error.message} /> : null}
          <Form<Values> id={formId} initValues={initial} disabled={saving} getFormApi={(api) => { formRef.current = api }}
            onValueChange={(values) => setDirty(Object.keys(initial).some((key) => !sameValue(values[key], initial[key])))}
            onSubmitFail={(errors) => {
              const first = Object.keys(errors)[0]
              if (first) focusField(first)
            }}
            onSubmit={(values) => {
              if (saving || inputPending) return
              const fields = normalize(values)
              const original = normalize(initial)
              if (editing && Object.entries(original).every(([key, value]) => sameValue(value, fields[key as keyof Fields]))) onClose()
              else onSave(fields)
            }}>
            {children}
          </Form>
        </div>
      </SideSheet>
      {visible && (dirty || saving) ? <EditorNavigationGuard saving={saving} onDiscard={() => {
        setDiscard(false)
        onClose()
      }} /> : null}
      <DiscardDialog visible={discard}
        onCancel={() => setDiscard(false)}
        onDiscard={() => {
          discardOpener.current = null
          setDiscard(false)
          onClose()
        }}
        afterClose={() => discardOpener.current?.focus({ preventScroll: true })} />
    </>
  )
}

export function DirectoryFormSelect({ field, ...props }: ComponentProps<typeof Form.Select>) {
  const form = useFormApi()
  return <Form.Select {...props} field={field} onSelect={(value) => form.setValue(field, value)} />
}
