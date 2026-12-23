import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import './component-examples.css'

export function ComponentExampleHeader({ title, description }: { title: string; description: string }) {
  return (
    <header className="page__header">
      <div>
        <h1 className="page__title">{title}</h1>
        <p className="page__desc">{description}</p>
      </div>
      <Link className="entry-link" to="/design-system"><ArrowLeft size={16} aria-hidden="true" />返回设计系统</Link>
    </header>
  )
}
