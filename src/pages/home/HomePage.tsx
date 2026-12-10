import { ChevronRight, History, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/app/auth/authContext'
import { navPages, useNavModel } from '@/app/routing/navigation'
import type { NavDisplayNode } from '@/app/routing/navigation'
import { readRecentPages } from '@/app/layout/recentPages'
import { useFavoritePages } from '@/app/layout/favoritePages'
import './home.css'

function EntryList({ pages }: { pages: NavDisplayNode[] }) {
  return (
    <div className="home-links">
      {pages.map(({ id, path, name, icon: Icon }) => (
        <Link key={id} className="home-link" to={path!} aria-label={`查看${name}`}>
          <Icon size={18} aria-hidden="true" className="home-link__icon" />
          <span>{name}</span>
          <ChevronRight size={16} aria-hidden="true" className="home-link__arrow" />
        </Link>
      ))}
    </div>
  )
}

export function HomePage() {
  const { user } = useAuth()
  const { tree, loading } = useNavModel()
  const pages = navPages(tree).filter((page) => page.path !== '/')
  const byPath = new Map(pages.map((page) => [page.path, page]))
  const favoritePaths = useFavoritePages(user?.id)
  const favorites = favoritePaths.flatMap((path) => {
    const page = byPath.get(path)
    return page ? [page] : []
  })
  const recent = (user ? readRecentPages(user.id) : []).flatMap((path) => {
    const page = byPath.get(path)
    return page ? [page] : []
  })
  const groups = tree.filter((node) => node.type === 'group')
  const topLevel = tree.filter((node) => node.type === 'page' && node.path !== '/')

  return (
    <div className="page home-page">
      <header className="page__header"><h1 className="page__title">后台工作台</h1></header>
      {favorites.length ? (
        <nav aria-labelledby="home-favorites-title" className="home-recent">
          <h2 id="home-favorites-title"><Star size={18} aria-hidden="true" />收藏页面</h2>
          <div className="home-recent__links">
            {favorites.map(({ id, name, path }) => <Link key={id} to={path!}>{name}</Link>)}
          </div>
        </nav>
      ) : null}
      {recent.length ? (
        <nav aria-labelledby="home-recent-title" className="home-recent">
          <h2 id="home-recent-title"><History size={18} aria-hidden="true" />最近访问</h2>
          <div className="home-recent__links">
            {recent.map(({ id, name, path }) => <Link key={id} to={path!} aria-label={`继续访问${name}`}>{name}</Link>)}
          </div>
        </nav>
      ) : null}
      {pages.length ? (
        <nav aria-label="工作台入口" className="home-entry-groups">
          {groups.map((group) => (
            <section key={group.id}>
              <h2>{group.name}</h2>
              <EntryList pages={navPages(group.children)} />
            </section>
          ))}
          {topLevel.length ? <section><h2>{groups.length ? '其他入口' : '可用页面'}</h2><EntryList pages={topLevel} /></section> : null}
        </nav>
      ) : loading ? <p role="status">正在加载工作台入口…</p> : <p>当前账号暂无其他可访问页面。</p>}
    </div>
  )
}
