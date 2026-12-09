import { ChevronRight, Palette, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../app/authContext'
import './home.css'

/** 首页快捷入口：与侧栏同源按有效权限收口 */
export function HomePage() {
  const { can } = useAuth()
  return (
    <div className="page home-page">
      <header className="page__header">
        <div>
          <h1 className="page__title">后台工作台</h1>
          <p className="page__desc">管理示例用户，或查阅界面组件和交互规范。</p>
        </div>
      </header>
      <nav className="home-links" aria-label="工作台入口">
        {can('users:view') ? (
          <Link className="home-link" to="/users" aria-label="查看用户管理">
            <span className="home-link__icon"><Users size={20} aria-hidden="true" /></span>
            <span>
              <strong>用户管理</strong>
              <span className="home-link__description">查找用户，新增或编辑用户资料。</span>
            </span>
            <ChevronRight className="home-link__arrow" size={16} aria-hidden="true" />
          </Link>
        ) : null}
        {can('design-system:view') ? (
          <Link className="home-link" to="/design-system" aria-label="查看设计系统">
            <span className="home-link__icon home-link__icon--neutral"><Palette size={20} aria-hidden="true" /></span>
            <span>
              <strong>设计系统</strong>
              <span className="home-link__description">查看控件、表单、表格和浮层的交互状态。</span>
            </span>
            <ChevronRight className="home-link__arrow" size={16} aria-hidden="true" />
          </Link>
        ) : null}
      </nav>
    </div>
  )
}
