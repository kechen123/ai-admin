/**
 * 演示账号入口：登录页快速填入与 Mock 校验共用同一份定义。
 * 账号与密码明确标注为演示用途；密码只在代码常量中比对，
 * 不进入存储、缓存或日志。三种演示账号绑定现有种子用户的稳定 ID。
 */
export interface DemoAccount {
  /** 登录账号 */
  login: string
  /** 显示名（登录页快捷入口） */
  label: string
  /** 绑定的种子用户稳定 ID */
  userId: string
  /** 演示密码（仅 Mock 比对，不落存储） */
  password: string
  /** 入口说明 */
  hint: string
}

export const demoAccounts: DemoAccount[] = [
  {
    login: 'admin',
    label: '管理员',
    userId: '2',
    password: 'admin-demo',
    hint: '拥有全部权限（授权锁定）',
  },
  {
    login: 'staff',
    label: '普通员工',
    userId: '3',
    password: 'staff-demo',
    hint: '可查看用户、商品、分类并编辑商品',
  },
  {
    login: 'viewer',
    label: '只读人员',
    userId: '4',
    password: 'viewer-demo',
    hint: '可查看商品和分类',
  },
]

/** 默认管理员绑定的用户：锁定完全授权，保护免于删除、停用或移除管理员角色 */
export const demoAdminUserId = '2'

export function findDemoAccount(login: string) {
  const value = login.trim().toLowerCase()
  return demoAccounts.find((account) => account.login === value)
}
