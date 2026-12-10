import type { ManagedCategory } from '@/features/categories/categoryModel'

/** [名称, 编码, 上级 ID 占位, 排序值, 状态]；parent 用条目序号（1 起）引用，0 表示根节点 */
type SeedEntry = [name: string, code: string, parentIndex: number, sortOrder: number, status: 'active' | 'inactive']

const entries: SeedEntry[] = [
  ['办公文具', 'OFFICE', 0, 10, 'active'],
  ['数码配件', 'DIGITAL', 0, 20, 'active'],
  ['家居日用', 'HOME', 0, 30, 'active'],
  ['餐厨用品', 'KITCHEN', 0, 40, 'inactive'],
  ['书写工具', 'WRITE', 1, 10, 'active'],
  ['文具收纳', 'OFFICE-STOR', 1, 20, 'active'],
  ['纸品本册', 'PAPER', 1, 30, 'inactive'],
  ['充电设备', 'CHARGE', 2, 10, 'active'],
  ['桌面外设', 'DESKTOP', 2, 20, 'active'],
  ['收纳整理', 'HOME-STOR', 3, 10, 'active'],
  ['清洁用品', 'CLEAN', 3, 20, 'active'],
  ['杯具', 'CUP', 4, 10, 'active'],
  ['餐具', 'TABLEWARE', 4, 20, 'inactive'],
  ['中性笔', 'pen', 5, 10, 'active'],
  ['铅笔', 'pencil', 5, 20, 'inactive'],
  ['马克笔', 'marker', 5, 30, 'active'],
  ['笔筒', 'pen-cup', 6, 10, 'active'],
  ['文件夹', 'folder', 6, 20, 'active'],
  ['笔记本', 'notebook', 7, 10, 'active'],
  ['便签纸', 'memo', 7, 20, 'active'],
  ['充电器', 'charger', 8, 10, 'active'],
  ['充电线', 'cable', 8, 20, 'active'],
  ['键盘', 'keyboard', 9, 10, 'active'],
  ['鼠标', 'mouse', 9, 20, 'active'],
  ['显示器支架', 'monitor-arm', 9, 30, 'inactive'],
  ['桌面收纳', 'desk-box', 10, 10, 'active'],
  ['衣物收纳', 'cloth-box', 10, 20, 'active'],
  ['抹布', 'clean-cloth', 11, 10, 'active'],
  ['清洁剂', 'cleaner', 11, 20, 'inactive'],
  ['保温杯', 'thermos', 12, 10, 'active'],
  ['玻璃杯', 'glass', 12, 20, 'active'],
  ['筷子', 'chopstick', 13, 10, 'active'],
  ['餐盘', 'plate', 13, 20, 'active'],
]

export const categorySeed: ManagedCategory[] = entries.map(([name, code, parentIndex, sortOrder, status], index) => ({
  id: `category-${index + 1}`,
  name,
  code,
  parentId: parentIndex === 0 ? null : `category-${parentIndex}`,
  sortOrder,
  status,
  updatedAt: new Date(Date.UTC(2026, 10, 18, 9, 0) - index * 1_800_000).toISOString(),
}))
