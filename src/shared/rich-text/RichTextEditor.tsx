import { useEffect } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import { RichTextToolbar } from './RichTextToolbar'
import { isWebUrl } from './richTextUrl'
import './rich-text.css'

const extensions = [
  StarterKit.configure({
    link: {
      openOnClick: false,
      defaultProtocol: 'https',
      isAllowedUri: (url, { defaultValidate }) => defaultValidate(url) && isWebUrl(url),
    },
  }),
  Image,
]

interface RichTextEditorProps {
  label: string
  value: string
  onChange?: (html: string) => void
  readOnly?: boolean
}

export function RichTextEditor({ label, value, onChange, readOnly = false }: RichTextEditorProps) {
  const editor = useEditor({
    extensions,
    content: value,
    editable: !readOnly,
    editorProps: {
      attributes: readOnly ? { 'aria-label': label }
        : { 'aria-label': label, role: 'textbox', 'aria-multiline': 'true' },
    },
    onUpdate: ({ editor }) => onChange?.(editor.isEmpty ? '' : editor.getHTML()),
  })

  useEffect(() => {
    if (!editor) return
    const current = editor.isEmpty ? '' : editor.getHTML()
    if (current !== value) {
      editor.chain().setMeta('addToHistory', false).setContent(value, { emitUpdate: false }).run()
    }
  }, [editor, value])

  useEffect(() => {
    editor?.setEditable(!readOnly, false)
    editor?.setOptions({
      editorProps: {
        attributes: readOnly ? { 'aria-label': label }
          : { 'aria-label': label, role: 'textbox', 'aria-multiline': 'true' },
      },
    })
  }, [editor, label, readOnly])

  return (
    <div className="rich-text" data-readonly={readOnly}>
      {editor && !readOnly ? <RichTextToolbar editor={editor} /> : null}
      {readOnly && !value ? <p className="rich-text__empty">暂无内容</p> : <EditorContent editor={editor} />}
    </div>
  )
}
