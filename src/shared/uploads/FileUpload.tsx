import { useEffect, useRef, useState } from 'react'
import { Button, Progress, Upload } from '@douyinfe/semi-ui-19'
import type { RenderFileItemProps, UploadProps, customRequestArgs } from '@douyinfe/semi-ui-19/lib/es/upload'
import { FileText, UploadCloud } from 'lucide-react'
import './uploads.css'

export interface FileUploadRequest {
  signal: AbortSignal
  onProgress: (loaded: number, total: number) => void
}

interface FileUploadProps {
  accept: string
  typesLabel: string
  maxSizeKB: number
  limit: number
  disabled?: boolean
  successText?: string
  emptyText?: string
  uploadFile: (file: File, request: FileUploadRequest) => Promise<unknown>
  onChange?: UploadProps['onChange']
}

const sizeNumber = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 1 })

function fileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 ** 2) return `${sizeNumber.format(bytes / 1024)} KB`
  return `${sizeNumber.format(bytes / 1024 ** 2)} MB`
}

function FileUploadRow({ item, successText }: { item: RenderFileItemProps; successText: string }) {
  const { name, fileInstance, status, percent, disabled, onRemove, onRetry, validateMessage } = item
  const failed = status === 'uploadFail' || status === 'validateFail'
  const completed = status === 'success'
  return (
    <div className="file-upload__row" role="listitem">
      <FileText className="file-upload__icon" size={18} aria-hidden="true" />
      <div className="file-upload__details">
        <span className="file-upload__name" title={name}>{name}</span>
        <span className="file-upload__meta" data-failed={failed} data-completed={completed}>
          {fileInstance ? <span>{fileSize(fileInstance.size)}</span> : null}
          <span>{failed ? (validateMessage || '处理失败') : completed ? successText : '处理中'}</span>
        </span>
        {status === 'uploading' && typeof percent === 'number' ? (
          <Progress percent={percent} aria-label={`${name}处理进度`} />
        ) : null}
      </div>
      <div className="file-upload__operations">
        {status === 'uploadFail' ? <Button size="small" theme="borderless" disabled={disabled}
          aria-label={`重试 ${name}`} onClick={onRetry}>重试</Button> : null}
        <Button size="small" type="tertiary" theme="borderless" disabled={disabled}
          aria-label={`移除 ${name}`} onClick={onRemove}>移除</Button>
      </div>
    </div>
  )
}

export function FileUpload({ accept, typesLabel, maxSizeKB, limit, disabled, uploadFile, onChange,
  successText = '已上传', emptyText }: FileUploadProps) {
  const upload = useRef<Upload>(null)
  const root = useRef<HTMLDivElement>(null)
  const pending = useRef(new Map<string, AbortController>())
  const [error, setError] = useState('')
  const [completed, setCompleted] = useState<{ uid: string; name: string }>()
  const maxSize = fileSize(maxSizeKB * 1024)

  function focusPicker() {
    root.current?.querySelector<HTMLElement>('.semi-upload-drag-area')?.focus({ preventScroll: true })
  }

  useEffect(() => {
    const requests = pending.current
    return () => {
      for (const request of requests.values()) request.abort()
      requests.clear()
    }
  }, [])

  async function send({ file, fileInstance, onProgress, onSuccess, onError }: customRequestArgs) {
    const request = new AbortController()
    pending.current.get(file.uid)?.abort()
    pending.current.set(file.uid, request)
    try {
      const response = await uploadFile(fileInstance, {
        signal: request.signal,
        onProgress: (loaded, total) => {
          if (!request.signal.aborted && total > 0) onProgress({ loaded, total })
        },
      })
      if (!request.signal.aborted) {
        onSuccess(response)
        setCompleted({ uid: file.uid, name: file.name })
      }
    } catch {
      if (!request.signal.aborted) onError({ status: 0 })
    } finally {
      if (pending.current.get(file.uid) === request) pending.current.delete(file.uid)
    }
  }

  return (
    <div ref={root} className="file-upload" onKeyDown={(event) => {
      // Semi 的拖放区域是模拟按钮，补齐 Enter 和空格激活。
      if (disabled || !(event.target instanceof HTMLElement) || !event.target.classList.contains('semi-upload-drag-area')) return
      if (event.key !== 'Enter' && event.key !== ' ') return
      event.preventDefault()
      upload.current?.openFileDialog()
    }}>
      <Upload ref={upload} action="" customRequest={(request) => void send(request)} draggable multiple={limit > 1}
        disabled={disabled} limit={limit} accept={accept} maxSize={maxSizeKB}
        dragIcon={<UploadCloud size={24} aria-hidden="true" />} dragMainText="点击选择或拖拽文件"
        dragSubText={`${typesLabel}。每个文件最大 ${maxSize}，最多 ${limit} 个。`}
        fileListTitle={({ fileList, onClear, clearText }) => <div className="file-upload__list-title">
          <span>已选择 {fileList.length} 个文件</span>
          {disabled ? null : <Button theme="borderless" type="tertiary" size="small" onClick={onClear}>{clearText}</Button>}
        </div>}
        renderFileItem={(item) => <FileUploadRow key={item.key} item={item} successText={successText} />}
        onOpenFileDialog={() => setError('')} onDrop={() => setError('')}
        onAcceptInvalid={() => setError(`文件格式不支持，请选择 ${typesLabel}。`)}
        onSizeError={() => setError(`文件超过 ${maxSize}，请缩小后重试。`)}
        onExceed={() => setError(`最多添加 ${limit} 个文件，请移除文件后重试。`)}
        onChange={onChange} onClear={() => {
          for (const request of pending.current.values()) request.abort()
          pending.current.clear()
          setCompleted(undefined)
          setError('')
          focusPicker()
        }} onRemove={(_file, _remaining, item) => {
          pending.current.get(item.uid)?.abort()
          pending.current.delete(item.uid)
          setCompleted((previous) => previous?.uid === item.uid ? undefined : previous)
          focusPicker()
        }} />
      {error ? <p className="upload-error" role="alert">{error}</p> : null}
      <p className={completed ? 'file-upload__announcement' : 'upload-hint'} role="status">
        {completed ? `${successText} ${completed.name}` : emptyText}
      </p>
    </div>
  )
}
