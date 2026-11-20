import { ActionsSection } from './ActionsSection'
import { DataSection } from './DataSection'
import { FormSection } from './FormSection'
import { InputsSection } from './InputsSection'
import { OverlaysSection } from './OverlaysSection'

export function DesignSystemPage() {
  return (
    <div className="page">
      <header className="page__header">
        <div>
          <h1 className="page__title">设计系统</h1>
          <p className="page__desc">查看常用组件的默认样式、交互状态和使用规范。</p>
        </div>
      </header>
      <nav className="ds-index" aria-label="组件分类">
        <a href="#ds-actions-title">操作</a>
        <a href="#ds-inputs-title">输入</a>
        <a href="#ds-form-title">表单</a>
        <a href="#ds-data-title">数据展示</a>
        <a href="#ds-overlays-title">浮层</a>
      </nav>
      <div className="ds-grid">
        <div className="ds-stack">
          <ActionsSection />
          <InputsSection />
          <OverlaysSection />
        </div>
        <FormSection />
        <DataSection />
      </div>
    </div>
  )
}
