import { Button, Toast } from '@douyinfe/semi-ui-19'
import { Copy } from 'lucide-react'

export function CopyButton({ text, label }: { text: string; label: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      Toast.success('已复制到剪贴板')
    } catch {
      Toast.error('无法写入剪贴板，请选中文本后手动复制。')
    }
  }

  return (
    <Button icon={<Copy size={16} aria-hidden="true" />} onClick={() => void copy()} disabled={!text}>
      {label}
    </Button>
  )
}
