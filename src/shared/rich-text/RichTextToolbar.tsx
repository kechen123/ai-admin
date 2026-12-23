import { useId, useState } from 'react'
import { Button, Input } from '@douyinfe/semi-ui-19'
import { Bold, Code, Eraser, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Quote, Redo2, Strikethrough, Underline, Undo2 } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useEditorState } from '@tiptap/react'
import type { Editor } from '@tiptap/react'
import { isWebUrl } from './richTextUrl'

function Tool({ icon: Icon, label, active, disabled, onClick }: {
  icon: LucideIcon
  label: string
  active?: boolean
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <Button aria-label={label} title={label} aria-pressed={active} disabled={disabled}
      theme={active ? 'light' : 'borderless'} type={active ? 'primary' : 'tertiary'}
      icon={<Icon size={17} aria-hidden="true" />} onMouseDown={(event) => event.preventDefault()} onClick={onClick} />
  )
}

export function RichTextToolbar({ editor }: { editor: Editor }) {
  const urlId = useId()
  const altId = useId()
  const errorId = useId()
  const [asset, setAsset] = useState<{ kind: 'link' | 'image'; url: string; alt: string }>()
  const [invalidUrl, setInvalidUrl] = useState(false)
  const state = useEditorState({
    editor,
    selector: ({ editor: instance }) => ({
      heading2: instance.isActive('heading', { level: 2 }),
      heading3: instance.isActive('heading', { level: 3 }),
      bold: instance.isActive('bold'),
      italic: instance.isActive('italic'),
      underline: instance.isActive('underline'),
      strike: instance.isActive('strike'),
      code: instance.isActive('code'),
      bulletList: instance.isActive('bulletList'),
      orderedList: instance.isActive('orderedList'),
      quote: instance.isActive('blockquote'),
      link: instance.isActive('link'),
      undo: instance.can().undo(),
      redo: instance.can().redo(),
    }),
  })

  function open(kind: 'link' | 'image') {
    setInvalidUrl(false)
    setAsset({ kind, url: kind === 'link' ? editor.getAttributes('link').href ?? '' : '', alt: '' })
  }

  function dismiss() {
    setAsset(undefined)
    editor.commands.focus()
  }

  function insert() {
    if (!asset) return
    const url = asset.url.trim()
    if (!isWebUrl(url)) {
      setInvalidUrl(true)
      return
    }
    if (asset.kind === 'image') {
      editor.chain().focus().insertContentAt(editor.state.selection.to, {
        type: 'image', attrs: { src: url, alt: asset.alt.trim() },
      }).run()
    } else if (editor.state.selection.empty && !editor.isActive('link')) {
      editor.chain().focus().insertContent({
        type: 'text', text: url, marks: [{ type: 'link', attrs: { href: url } }],
      }).run()
    } else {
      editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run()
    }
    setAsset(undefined)
  }

  return (
    <>
      <div className="rich-text__toolbar" role="group" aria-label="格式工具">
        <Tool icon={Heading2} label="二级标题" active={state.heading2} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} />
        <Tool icon={Heading3} label="三级标题" active={state.heading3} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} />
        <Tool icon={Bold} label="加粗" active={state.bold} onClick={() => editor.chain().focus().toggleBold().run()} />
        <Tool icon={Italic} label="斜体" active={state.italic} onClick={() => editor.chain().focus().toggleItalic().run()} />
        <Tool icon={Underline} label="下划线" active={state.underline} onClick={() => editor.chain().focus().toggleUnderline().run()} />
        <Tool icon={Strikethrough} label="删除线" active={state.strike} onClick={() => editor.chain().focus().toggleStrike().run()} />
        <Tool icon={Code} label="行内代码" active={state.code} onClick={() => editor.chain().focus().toggleCode().run()} />
        <Tool icon={List} label="无序列表" active={state.bulletList} onClick={() => editor.chain().focus().toggleBulletList().run()} />
        <Tool icon={ListOrdered} label="有序列表" active={state.orderedList} onClick={() => editor.chain().focus().toggleOrderedList().run()} />
        <Tool icon={Quote} label="引用" active={state.quote} onClick={() => editor.chain().focus().toggleBlockquote().run()} />
        <Tool icon={Link2} label="插入或编辑链接" active={state.link} onClick={() => open('link')} />
        <Tool icon={ImagePlus} label="插入图片" onClick={() => open('image')} />
        <Tool icon={Eraser} label="清除格式" onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()} />
        <Tool icon={Undo2} label="撤销" disabled={!state.undo} onClick={() => editor.chain().focus().undo().run()} />
        <Tool icon={Redo2} label="重做" disabled={!state.redo} onClick={() => editor.chain().focus().redo().run()} />
      </div>
      {asset ? (
        <div className="rich-text__insert" onKeyDown={(event) => {
          if (event.key === 'Escape') { event.stopPropagation(); dismiss() }
          if (event.key === 'Enter' && event.target instanceof HTMLInputElement && !event.nativeEvent.isComposing) {
            event.preventDefault()
            insert()
          }
        }}>
          <label htmlFor={urlId}>{asset.kind === 'link' ? '链接地址' : '图片地址'}</label>
          <Input id={urlId} value={asset.url} autoFocus placeholder="https://example.com"
            validateStatus={invalidUrl ? 'error' : 'default'} aria-describedby={invalidUrl ? errorId : undefined}
            onChange={(url) => { setAsset({ ...asset, url }); setInvalidUrl(false) }} />
          {invalidUrl ? <p id={errorId} role="alert">请输入有效的 HTTP 或 HTTPS 地址。</p> : null}
          {asset.kind === 'image' ? <>
            <label htmlFor={altId}>图片说明（选填）</label>
            <Input id={altId} value={asset.alt} onChange={(alt) => setAsset({ ...asset, alt })} />
          </> : null}
          <div className="rich-text__actions">
            <Button type="primary" theme="solid" onClick={insert}>应用</Button>
            {asset.kind === 'link' && state.link ? <Button onClick={() => {
              editor.chain().focus().extendMarkRange('link').unsetLink().run()
              setAsset(undefined)
            }}>移除链接</Button> : null}
            <Button onClick={dismiss}>取消</Button>
          </div>
        </div>
      ) : null}
    </>
  )
}
