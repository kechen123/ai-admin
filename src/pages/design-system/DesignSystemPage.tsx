import { ActionsSection } from './ActionsSection'
import { DataSection } from './DataSection'
import { FormSection } from './FormSection'
import { InputsSection } from './InputsSection'
import { OverlaysSection } from './OverlaysSection'

export function DesignSystemPage() {
  return (
    <div className="page">
      <header className="page__header">
        <h1 className="page__title">设计系统</h1>
        <p className="page__desc">后台工作台的基础组件、交互反馈与示例数据请求，按操作、输入、表单、数据展示、浮层组织。</p>
      </header>
      <ActionsSection />
      <InputsSection />
      <FormSection />
      <DataSection />
      <OverlaysSection />
    </div>
  )
}
