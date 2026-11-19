import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

export function HomePage() {
  return (
    <div className="page">
      <header className="page__header">
        <h1 className="page__title">后台工作台</h1>
        <p className="page__desc">
          面向各类后台业务的通用前端底座。当前为基础工程与 UI 设计系统阶段，提供共用布局、主题与组件示例。
        </p>
      </header>
      <Link className="entry-link" to="/design-system">
        <span>查看设计系统</span>
        <ArrowRight size={16} strokeWidth={2} aria-hidden="true" focusable="false" />
      </Link>
    </div>
  )
}
