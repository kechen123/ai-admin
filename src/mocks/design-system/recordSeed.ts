import type { DemoRecord } from './recordContract'

export const demoRecords: DemoRecord[] = [
  {
    id: 'REC-2026-001',
    name: '示例记录 001',
    owner: '负责人甲',
    status: 'active',
    updatedAt: '2026-11-18 09:30',
    description: '用于演示数据展示的中性示例记录，无真实业务含义。',
  },
  {
    id: 'REC-2026-002',
    name: '示例记录 002',
    owner: '负责人乙',
    status: 'pending',
    updatedAt: '2026-11-18 11:05',
    description: '用于演示状态标签与筛选行为的中性示例记录。',
  },
  {
    id: 'REC-2026-003',
    name: '示例记录 003',
    owner: '负责人丙',
    status: 'active',
    updatedAt: '2026-11-17 16:42',
    description: '用于演示关键字筛选的中性示例记录。',
  },
  {
    id: 'REC-2026-004',
    name: '示例记录 004',
    owner: '负责人甲',
    status: 'inactive',
    updatedAt: '2026-11-17 10:18',
    description: '用于演示停用状态展示的中性示例记录。',
  },
  {
    id: 'REC-2026-005',
    name: '示例记录 005',
    owner: '负责人丁',
    status: 'active',
    updatedAt: '2026-11-16 14:55',
    description: '用于演示行操作与详情抽屉的中性示例记录。',
  },
  {
    id: 'REC-2026-006',
    name: '示例记录 006',
    owner: '负责人乙',
    status: 'pending',
    updatedAt: '2026-11-16 09:07',
    description: '用于演示组合筛选的中性示例记录。',
  },
]
