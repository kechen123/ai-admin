import { useState } from 'react'
import { Button } from '@douyinfe/semi-ui-19'
import { CopyButton } from '@/shared/browser/CopyButton'
import { RichTextEditor } from '@/shared/rich-text/RichTextEditor'
import { ComponentExampleHeader } from './ComponentExampleHeader'

const sample = '<h2>发货时间调整通知</h2><p>从本周五起，常规订单的发货时间调整为工作日 16:00 前。</p>'
  + '<ul><li>16:00 前确认的订单当天发货。</li><li>节假日订单于下一个工作日处理。</li></ul>'
  + '<blockquote>如有加急订单，请在商品备注中说明。</blockquote>'

const views = [
  { id: 'edit', label: '编辑' },
  { id: 'preview', label: '预览' },
  { id: 'html', label: 'HTML 源码' },
] as const

export function RichTextPage() {
  const [value, setValue] = useState(sample)
  const [view, setView] = useState<(typeof views)[number]['id']>('edit')

  return (
    <div className="page">
      <ComponentExampleHeader title="富文本编辑器" description="用于公告、商品说明等内容，可编辑格式、插入链接和图片，并预览排版。" />
      <div className="component-example">
        <div className="component-example__tools">
          <div className="component-example__actions" role="group" aria-label="富文本视图">
            {views.map(({ id, label }) => (
              <Button key={id} type={view === id ? 'primary' : 'tertiary'} aria-pressed={view === id}
                onClick={() => setView(id)}>{label}</Button>
            ))}
          </div>
          {view === 'html' ? <CopyButton text={value} label="复制 HTML" /> : null}
        </div>
        <div hidden={view !== 'edit'}>
          <RichTextEditor label="富文本内容" value={value} onChange={setValue} />
        </div>
        {view === 'preview' ? <div role="region" aria-label="富文本预览">
          <RichTextEditor label="富文本预览内容" value={value} readOnly />
        </div> : null}
        {view === 'html' ? <textarea className="component-example__code component-example__source"
          aria-label="HTML 源码" value={value} readOnly /> : null}
      </div>
    </div>
  )
}
