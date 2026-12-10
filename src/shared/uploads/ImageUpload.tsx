import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '@douyinfe/semi-ui-19'
import { Plus } from 'lucide-react'
import { UploadImage } from './UploadImage'
import './uploads.css'

interface ImageUploadProps {
  id?: string
  label: string
  value?: string
  onChange?: (value: string) => void
  disabled?: boolean
  accept: string
  hint: string
  replaceLabel?: string
  removeLabel?: string
  prepareImage: (file: File, signal: AbortSignal) => Promise<string>
  onPendingChange?: (pending: boolean) => void
}

export function ImageUpload({ id, label, value, onChange, disabled, accept, hint, replaceLabel = '更换图片',
  removeLabel = '移除图片', prepareImage, onPendingChange }: ImageUploadProps) {
  const input = useRef<HTMLInputElement>(null)
  const tile = useRef<HTMLButtonElement>(null)
  const active = useRef<AbortController>(null)
  const pendingListener = useRef(onPendingChange)
  const hintId = useId()
  const errorId = useId()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const blocked = disabled || pending
  const tileLabel = value ? (expanded ? '收起大图' : '查看大图') : '选择图片'

  useEffect(() => { pendingListener.current = onPendingChange }, [onPendingChange])

  useEffect(() => () => {
    if (!active.current) return
    active.current.abort()
    active.current = null
    pendingListener.current?.(false)
  }, [])

  async function selectImage(files: FileList | null) {
    if (!files?.length || disabled || active.current) return
    if (files.length > 1) {
      setError('一次只能选择一张图片。')
      return
    }

    const attempt = new AbortController()
    active.current = attempt
    setError('')
    setPending(true)
    onPendingChange?.(true)
    try {
      const source = await prepareImage(files[0], attempt.signal)
      if (!attempt.signal.aborted) onChange?.(source)
    } catch (reason) {
      if (!attempt.signal.aborted) setError(reason instanceof Error ? reason.message : '图片处理失败，请重试。')
    } finally {
      if (!attempt.signal.aborted) {
        active.current = null
        setPending(false)
        pendingListener.current?.(false)
      }
    }
  }

  return (
    <div className="image-upload">
      <div className="image-upload__controls">
        <button type="button" ref={tile} id={id} className="image-upload__tile" disabled={blocked}
          aria-label={tileLabel} title={tileLabel} aria-describedby={error ? `${hintId} ${errorId}` : hintId}
          aria-expanded={value ? expanded : undefined} aria-busy={pending} data-filled={Boolean(value)}
          data-dragging={dragging && !blocked}
          onClick={() => value ? setExpanded(!expanded) : input.current?.click()}
          onDragOver={(event) => {
            if (!event.dataTransfer.types.includes('Files')) return
            event.preventDefault()
            if (!blocked) setDragging(true)
          }} onDragLeave={(event) => {
            if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDragging(false)
          }} onDrop={(event) => {
            event.preventDefault()
            setDragging(false)
            void selectImage(event.dataTransfer.files)
          }}>
          {value ? <UploadImage source={value} alt={`${label}缩略图`} /> : <Plus size={28} strokeWidth={1.5} aria-hidden="true" />}
        </button>
        {value ? <div className="image-upload__actions">
          <Button theme="borderless" disabled={blocked} onClick={() => input.current?.click()}>{replaceLabel}</Button>
          <Button type="tertiary" theme="borderless" disabled={blocked} onClick={() => {
            setError('')
            setExpanded(false)
            onChange?.('')
            tile.current?.focus()
          }}>{removeLabel}</Button>
        </div> : null}
        <input ref={input} type="file" aria-label={`${label}文件`} accept={accept} hidden disabled={blocked}
          onChange={(event) => {
            void selectImage(event.currentTarget.files)
            event.currentTarget.value = ''
          }} />
      </div>
      <p id={hintId} className="upload-hint">{hint}</p>
      {pending ? <p className="upload-hint" role="status">正在处理图片…</p> : null}
      {error ? <p id={errorId} className="upload-error" role="alert">{error}</p> : null}
      {value && expanded ? <div className="image-upload__preview"><UploadImage source={value} alt={`${label}大图`} /></div> : null}
    </div>
  )
}
