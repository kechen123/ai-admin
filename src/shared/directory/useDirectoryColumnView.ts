import type { ColumnProps } from '@douyinfe/semi-ui-19/lib/es/table'
import { useDirectoryPreferences } from './directoryViewPreference'
import type { ViewColumns } from './directoryViewPreference'
import { useDirectoryWidth } from './useDirectoryWidth'

export function useDirectoryColumnView(namespace: string, owner: string | undefined, optional: ViewColumns) {
  const preferences = useDirectoryPreferences(namespace, owner, optional)
  const { sectionRef, width } = useDirectoryWidth()
  const narrow = width > 0 && width < 700

  function fitColumns<Row extends object>(columns: ColumnProps<Row>[]) {
    const shown = columns.filter(({ dataIndex }) => !dataIndex || !preferences.hidden.includes(dataIndex))
    const visible = narrow ? shown.map((column, index) => {
      if (index === 0) return { ...column, width: undefined }
      if (column.key === 'actions' && typeof column.width === 'number') return { ...column, width: Math.min(164, column.width) }
      return column
    }) : shown
    const minimumWidth = (column: ColumnProps<Row>, index: number) =>
      typeof column.width === 'number' ? column.width : narrow && index === 0 ? 104 : 144
    let requiredWidth = visible.reduce((total, column, index) => total + minimumWidth(column, index), 0)
    // 从末尾移除可选列，优先保留靠近名称的字段。
    for (let index = visible.length - 1; width > 0 && requiredWidth > width && index >= 0; index -= 1) {
      const column = visible[index]
      if (!column.dataIndex || !Object.hasOwn(optional, column.dataIndex)) continue
      requiredWidth -= minimumWidth(column, index)
      visible.splice(index, 1)
    }
    return { columns: visible, sticky: width === 0 || requiredWidth <= width }
  }

  return { preferences, sectionRef, narrow, fitColumns }
}
