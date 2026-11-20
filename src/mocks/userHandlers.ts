import { http, HttpResponse } from 'msw'
import { userDepartments, usersUrl } from '../pages/users/usersApi'
import type { ManagedUser, UserFields } from '../pages/users/usersApi'
import { createDemoStore, demoList, mockError, withDemoDelay } from './demoStore'

const names = [
  '林知远', '陈若宁', '周亦舟', '宋清禾', '许南初', '方舒阳', '顾念安', '陆怀川',
  '沈溪月', '叶君言', '苏书容', '江云起', '程予白', '夏晴岚', '唐望舒', '闻新雨',
  '简文嘉', '白思行', '钟语棠', '梁景明', '顾星遥', '罗以宁', '徐昭文', '谢向晚',
  '韩景初', '严子航',
]

const seed: ManagedUser[] = names.map((name, index) => ({
  id: String(index + 1),
  name,
  email: `user${String(index + 1).padStart(2, '0')}@example.com`,
  department: userDepartments[index % userDepartments.length],
  status: index % 5 === 4 ? 'inactive' : 'active',
  notes: '',
  updatedAt: new Date(Date.UTC(2026, 10, 17, 10, 30) - index * 3_600_000).toISOString(),
}))
const store = createDemoStore('users', seed)
const missing = '该用户已不存在。'

async function writeUser(request: Request, id?: string) {
  const body = await request.json().catch(() => null) as Partial<UserFields> | null
  if (!body || typeof body !== 'object' || Array.isArray(body)) return mockError('请输入有效的用户资料。')
  const users = store.read()
  const current = users.find((user) => user.id === id)
  if (id && !current) return mockError(missing, 404)

  const fields = { ...current, ...body }
  const name = typeof fields.name === 'string' ? fields.name.trim() : ''
  const email = typeof fields.email === 'string' ? fields.email.trim().toLowerCase() : ''
  const department = userDepartments.find((value) => value === fields.department)
  const status = fields.status
  const notes = typeof fields.notes === 'string' ? fields.notes.trim() : ''
  if (name.length < 2 || name.length > 30) return mockError('姓名须为 2–30 个字符。', 400, 'name')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return mockError('请输入有效的邮箱地址。', 400, 'email')
  if (!department) return mockError('请选择部门。', 400, 'department')
  if (status !== 'active' && status !== 'inactive') return mockError('请选择状态。', 400, 'status')
  if (notes.length > 200) return mockError('备注最多 200 个字符。', 400, 'notes')
  if (users.some((user) => user.id !== id && user.email === email)) {
    return mockError('该邮箱已被其他用户使用。', 409, 'email')
  }

  const user: ManagedUser = {
    id: id ?? crypto.randomUUID(), name, email, department, status, notes,
    updatedAt: new Date().toISOString(),
  }
  store.write([user, ...users.filter((entry) => entry.id !== id)])
  return HttpResponse.json(user, { status: current ? 200 : 201 })
}

export const userHandlers = [
  http.get(usersUrl, ({ request }) => withDemoDelay(() => demoList(request, store.read(), (user, query) => {
    const keyword = query.keyword.toLowerCase()
    return (query.status === 'all' || user.status === query.status) &&
      (user.name.toLowerCase().includes(keyword) || user.email.includes(keyword))
  }, { name: (user) => user.name, email: (user) => user.email, department: (user) => user.department, status: (user) => user.status }))),
  http.post(usersUrl, ({ request }) => store.mutate(() => writeUser(request))),
  http.post(`${usersUrl}/reset`, () => store.mutate(store.reset)),
  http.patch(`${usersUrl}/:id`, ({ request, params }) => store.mutate(() => writeUser(request, String(params.id)))),
  http.delete(`${usersUrl}/:id`, ({ params }) => store.mutate(() => store.remove(String(params.id), missing))),
]
