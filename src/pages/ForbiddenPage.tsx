import { Link } from 'react-router-dom'

/** 已登录但越权时的 403 页面反馈（守卫先于业务页面挂载） */
export function ForbiddenPage() {
  return (
    <div className="page">
      <header className="page__header">
        <h1 className="page__title">无权访问</h1>
        <p className="page__desc">
          当前账号没有访问该页面的权限。可返回首页继续其他操作，或联系管理员调整角色授权后重试。
        </p>
      </header>
      <Link className="entry-link" to="/">
        返回首页
      </Link>
    </div>
  )
}
