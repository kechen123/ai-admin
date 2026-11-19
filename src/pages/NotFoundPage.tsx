import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="page">
      <header className="page__header">
        <h1 className="page__title">页面不存在</h1>
        <p className="page__desc">你访问的地址没有对应页面。</p>
      </header>
      <Link className="entry-link" to="/">
        返回首页
      </Link>
    </div>
  )
}
