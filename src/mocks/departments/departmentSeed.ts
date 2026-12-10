import type { ManagedDepartment } from '@/features/system/departments/departmentModel'

/**
 * 部门种子：稳定映射 v1 的四个部门名称到部门种子 ID
 * （旧本地数据缺少 departmentId 时按名称映射兼容）。
 */
export const departmentIdByName: Record<string, string> = {
  '产品设计': 'dept-design',
  '工程研发': 'dept-engineering',
  '客户运营': 'dept-cs',
  '组织行政': 'dept-org',
}

export const departmentSeed: ManagedDepartment[] = [
  {
    id: 'dept-design',
    name: '产品设计',
    code: 'design',
    parentId: null,
    leader: '林知远',
    contact: '138-0000-0001',
    sortOrder: 10,
    status: 'active',
    updatedAt: '2026-11-15T09:00:00.000Z',
  },
  {
    id: 'dept-design-ux',
    name: '用户体验组',
    code: 'design-ux',
    parentId: 'dept-design',
    leader: '沈溪月',
    contact: '138-0000-0002',
    sortOrder: 15,
    status: 'active',
    updatedAt: '2026-11-15T09:00:00.000Z',
  },
  {
    id: 'dept-engineering',
    name: '工程研发',
    code: 'engineering',
    parentId: null,
    leader: '周亦舟',
    contact: '138-0000-0003',
    sortOrder: 20,
    status: 'active',
    updatedAt: '2026-11-15T09:00:00.000Z',
  },
  {
    id: 'dept-cs',
    name: '客户运营',
    code: 'customer-ops',
    parentId: null,
    leader: '顾念安',
    contact: '138-0000-0004',
    sortOrder: 30,
    status: 'active',
    updatedAt: '2026-11-15T09:00:00.000Z',
  },
  {
    id: 'dept-org',
    name: '组织行政',
    code: 'organization',
    parentId: null,
    leader: '宋清禾',
    contact: '138-0000-0005',
    sortOrder: 40,
    status: 'active',
    updatedAt: '2026-11-15T09:00:00.000Z',
  },
  {
    id: 'dept-legacy',
    name: '历史部门',
    code: 'legacy',
    parentId: null,
    leader: '',
    contact: '',
    sortOrder: 50,
    status: 'inactive',
    updatedAt: '2026-11-14T09:00:00.000Z',
  },
]
