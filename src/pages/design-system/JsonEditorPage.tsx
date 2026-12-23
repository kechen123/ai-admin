import { useRef, useState } from 'react'
import { Button, JsonViewer } from '@douyinfe/semi-ui-19'
import { CopyButton } from '@/shared/browser/CopyButton'
import { ComponentExampleHeader } from './ComponentExampleHeader'

const sample = `{
  "name": "商品列表",
  "pageSize": 20,
  "columns": ["name", "price", "stock"],
  "filters": {
    "status": "listed",
    "includeOutOfStock": false
  }
}`

export function JsonEditorPage() {
  const editor = useRef<JsonViewer>(null)
  const [value, setValue] = useState(sample)
  const [result, setResult] = useState<'valid' | 'invalid'>()

  function validate(format: boolean) {
    const current = editor.current
    if (!current) return
    try {
      JSON.parse(current.getValue())
    } catch {
      setResult('invalid')
      return
    }
    setResult('valid')
    if (format) current.format()
  }

  return (
    <div className="page">
      <ComponentExampleHeader title="JSON 编辑器" description="用于配置和接口结果的查看、编辑、查找与校验。" />
      <div className="component-example">
        <div className="component-example__actions">
          <Button type="primary" theme="solid" onClick={() => validate(true)}>格式化</Button>
          <Button onClick={() => validate(false)}>校验 JSON</Button>
          <CopyButton text={value} label="复制 JSON" />
        </div>
        {result ? <p className="component-example__status" data-invalid={result === 'invalid'} role="status">
          {result === 'valid' ? 'JSON 格式有效。' : 'JSON 格式有误，请检查标点、引号和括号。'}
        </p> : null}
        <div className="component-example__json" role="group" aria-label="JSON 内容">
          <JsonViewer ref={editor} value={sample} showSearch width="100%" height={360}
            onChange={(next) => { setValue(next); setResult(undefined) }} />
        </div>
      </div>
    </div>
  )
}
