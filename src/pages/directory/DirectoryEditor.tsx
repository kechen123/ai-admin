import { useEffect, useId, useRef, useState } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { Banner, Button, Form, Modal, SideSheet, useFormApi } from '@douyinfe/semi-ui-19'
import type { FormApi } from '@douyinfe/semi-ui-19/lib/es/form'
import { ApiError } from '../../app/apiClient'

type FormValues = Record<string, string | number | string[]>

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
  children: ReactNode
}

export function DirectoryEditor<Values extends FormValues, Fields extends object>({
  visible, editing, entity, saving, error, initial, normalize, title: titleOverride, onSave, onClose, onAfterClose, children,
}: DirectoryEditorProps<Values, Fields>) {
  const formId = useId()
  const bodyRef = useRef<HTMLDivElement>(null)
  const formRef = useRef<FormApi<Values>>(null)
  const discardOpener = useRef<HTMLElement | null>(null)
  const [discard, setDiscard] = useState(false)
  const title = titleOverride ?? `${editing ? '编辑' : '新增'}${entity}`
  const fieldError = error instanceof ApiError && error.field && Object.hasOwn(initial, error.field) ? error : null

  useEffect(() => {
    if (!visible) return
    const frame = requestAnimationFrame(() => bodyRef.current?.querySelector('input')?.focus({ preventScroll: true }))
    return () => cancelAnimationFrame(frame)
  }, [visible])

  useEffect(() => {
    if (fieldError?.field) formRef.current?.setError(fieldError.field, fieldError.message)
  }, [fieldError])

  function requestClose() {
    if (saving || discard) return
    const values = formRef.current?.getValues()
    if (values && Object.keys(initial).some((key) => String(values[key] ?? '') !== String(initial[key] ?? ''))) {
      discardOpener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      setDiscard(true)
    } else {
      onClose()
    }
  }

  return (
    <>
      <SideSheet title={title} aria-label={title} visible={visible} width="min(480px, 100vw)"
        closeOnEsc={!saving && !discard} closable={!saving} maskClosable={false} onCancel={requestClose}
        afterVisibleChange={(shown) => { if (!shown) onAfterClose() }}
        footer={
          <div className="directory-editor__actions">
            <Button disabled={saving} onClick={requestClose}>取消</Button>
            <Button type="primary" theme="solid" htmlType="submit" form={formId} loading={saving} disabled={saving}>
              {editing ? '保存修改' : title}
            </Button>
          </div>
        }>
        <div ref={bodyRef} className="directory-editor">
          {error && !fieldError ? <Banner type="danger" closeIcon={null} description={error.message} /> : null}
          <Form<Values> id={formId} initValues={initial} disabled={saving} getFormApi={(api) => { formRef.current = api }}
            onSubmit={(values) => {
              if (saving) return
              const fields = normalize(values)
              const original = normalize(initial)
              if (editing && Object.entries(original).every(([key, value]) => sameValue(value, fields[key as keyof Fields]))) onClose()
              else onSave(fields)
            }}>
            {children}
          </Form>
        </div>
      </SideSheet>
      <Modal title="放弃未保存的修改？" visible={discard} okText="放弃修改" cancelText="继续编辑"
        okButtonProps={{ type: 'danger', theme: 'solid' }} maskClosable={false}
        onCancel={() => setDiscard(false)}
        onOk={() => {
          discardOpener.current = null
          setDiscard(false)
          onClose()
        }}
        afterClose={() => discardOpener.current?.focus({ preventScroll: true })}>
        <p>已填写的内容将丢失。</p>
      </Modal>
    </>
  )
}

export function DirectoryFormSelect({ field, ...props }: ComponentProps<typeof Form.Select>) {
  const form = useFormApi()
  return <Form.Select {...props} field={field} onSelect={(value) => form.setValue(field, value)} />
}
