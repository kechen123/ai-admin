import { ChevronRight, FileJson, Shapes, TextCursorInput } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ActionsSection } from './ActionsSection'
import { DataSection } from './DataSection'
import { FeedbackSection } from './FeedbackSection'
import { FormSection } from './FormSection'
import { InputsSection } from './InputsSection'
import { MediaSection } from './MediaSection'
import { NavigationSection } from './NavigationSection'
import { OverlaysSection } from './OverlaysSection'
import './component-examples.css'

const componentLinks = [
  { path: '/design-system/icons', label: '图标集合', Icon: Shapes },
  { path: '/design-system/rich-text', label: '富文本编辑器', Icon: TextCursorInput },
  { path: '/design-system/json', label: 'JSON 编辑器', Icon: FileJson },
]

export function DesignSystemPage() {
  return (
    <div className="page">
      <header className="page__header">
        <div>
          <h1 className="page__title">设计系统</h1>
          <p className="page__desc">查看常用组件的默认样式、交互状态和使用规范。</p>
        </div>
      </header>
      <nav className="component-links" aria-label="组件示例">
        {componentLinks.map(({ path, label, Icon }) => (
          <Link key={path} className="component-links__item" to={path}>
            <Icon size={20} aria-hidden="true" />{label}<ChevronRight size={16} aria-hidden="true" />
          </Link>
        ))}
      </nav>
      <nav className="ds-index" aria-label="组件分类">
        <a href="#ds-actions-title">操作</a>
        <a href="#ds-inputs-title">输入</a>
        <a href="#ds-feedback-title">状态与反馈</a>
        <a href="#ds-overlays-title">浮层</a>
        <a href="#ds-form-title">表单</a>
        <a href="#ds-navigation-title">导航与层级</a>
        <a href="#ds-data-title">数据展示</a>
        <a href="#ds-media-title">上传与图片</a>
      </nav>
      <div className="ds-grid">
        <ActionsSection />
        <InputsSection />
        <FeedbackSection />
        <OverlaysSection />
        <FormSection />
        <NavigationSection />
        <DataSection />
        <MediaSection />
      </div>
    </div>
  )
}
