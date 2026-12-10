import type { ManagedUser } from '@/features/users/userModel'

const names = [
  '林知远', '陈若宁', '周亦舟', '宋清禾', '许南初', '方舒阳', '顾念安', '陆怀川',
  '沈溪月', '叶君言', '苏书容', '江云起', '程予白', '夏晴岚', '唐望舒', '闻新雨',
  '简文嘉', '白思行', '钟语棠', '梁景明', '顾星遥', '罗以宁', '徐昭文', '谢向晚',
  '韩景初', '严子航',
]

/** 种子部门 ID（与 v1 四个部门名称的映射一致：产品设计 / 工程研发 / 客户运营 / 组织行政） */
const seedDepartmentIds = ['dept-design', 'dept-engineering', 'dept-cs', 'dept-org']

/** 演示账号绑定的角色：管理员 / 普通员工 / 只读人员（稳定 ID 与 authAccounts 一致） */
function seedRoleIds(index: number): string[] {
  const id = index + 1
  if (id === 2) return ['role-admin']
  if (id === 3) return ['role-staff']
  if (id === 4) return ['role-viewer']
  if (id >= 5 && id <= 12) return ['role-staff']
  if (id >= 13 && id <= 18) return ['role-viewer']
  if (id >= 19 && id <= 21) return ['role-ops']
  return []
}

export const userSeed: ManagedUser[] = names.map((name, index) => ({
  id: String(index + 1),
  name,
  email: `user${String(index + 1).padStart(2, '0')}@example.com`,
  departmentId: seedDepartmentIds[index % seedDepartmentIds.length],
  status: index % 5 === 4 ? 'inactive' : 'active',
  notes: '',
  roleIds: seedRoleIds(index),
  updatedAt: new Date(Date.UTC(2026, 10, 17, 10, 30) - index * 3_600_000).toISOString(),
}))
