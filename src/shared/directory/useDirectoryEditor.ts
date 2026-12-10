import { useRef, useState } from 'react'
import type { RefObject } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Toast } from '@douyinfe/semi-ui-19'
import { restoreDirectoryFocus } from './directoryFocus'

export function useDirectoryEditor<Row extends { id: string }, Fields>(
  entity: string,
  save: (fields: Fields, id?: string) => Promise<Row>,
  refresh: () => Promise<void>,
  fallback: RefObject<HTMLDivElement | null>,
  onSaved?: (row: Row, editing: boolean) => string,
) {
  const [editor, setEditor] = useState<{ row?: Row; shown: boolean }>()
  const opener = useRef<HTMLElement | null>(null)
  const mutation = useMutation({
    mutationFn: ({ fields, id }: { fields: Fields; id?: string }) => save(fields, id),
    onSuccess: (row, { id }) => {
      void refresh()
      close()
      Toast.success(onSaved?.(row, Boolean(id)) ?? (id ? `已保存${entity}修改` : `已新增${entity}`))
    },
  })

  function close() {
    setEditor((current) => current && { ...current, shown: false })
  }

  function open(button: HTMLElement, row?: Row) {
    opener.current = button
    mutation.reset()
    setEditor({ row, shown: true })
  }

  return {
    open,
    row: editor?.row,
    editorProps: {
      visible: editor?.shown ?? false,
      editing: Boolean(editor?.row),
      entity,
      saving: mutation.isPending,
      error: mutation.error,
      onClose: close,
      onAfterClose: () => restoreDirectoryFocus(opener.current, fallback.current),
      onSave: (fields: Fields) => mutation.mutate({ fields, id: editor?.row?.id }),
    },
  }
}
