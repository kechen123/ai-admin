import { useState } from 'react'
import { Input, Select } from '@douyinfe/semi-ui-19'
import { Search } from 'lucide-react'
import './design-system.css'

export function InputsSection() {
  const [name, setName] = useState('')
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState<string | null>(null)

  return (
    <section className="ds-section" aria-labelledby="ds-inputs-title">
      <h2 className="ds-section__title" id="ds-inputs-title">
        输入
      </h2>
      <div className="ds-row ds-fields">
        <div className="ds-field">
          <label className="ds-field__label" htmlFor="ds-demo-name">
            名称
          </label>
          <Input
            id="ds-demo-name"
            placeholder="请输入名称"
            showClear
            value={name}
            onChange={setName}
          />
        </div>
        <div className="ds-field">
          <label className="ds-field__label" htmlFor="ds-demo-search">
            搜索关键字
          </label>
          <Input
            id="ds-demo-search"
            placeholder="搜索关键字"
            prefix={<Search size={14} aria-hidden="true" focusable="false" />}
            showClear
            value={keyword}
            onChange={setKeyword}
          />
        </div>
        <div className="ds-field">
          <span className="ds-field__label" id="ds-demo-status-label">
            状态选择
          </span>
          <Select
            aria-labelledby="ds-demo-status-label"
            placeholder="请选择状态"
            showClear
            value={status}
            onChange={(value) => setStatus(value as string | null)}
            optionList={[
              { value: 'active', label: '启用' },
              { value: 'inactive', label: '停用' },
              { value: 'pending', label: '待审核' },
            ]}
          />
        </div>
        <div className="ds-field">
          <label className="ds-field__label" htmlFor="ds-disabled-name">禁用输入</label>
          <Input id="ds-disabled-name" value="由系统填入" disabled />
        </div>
        <div className="ds-field">
          <span className="ds-field__label" id="ds-disabled-status-label">禁用选择</span>
          <Select aria-labelledby="ds-disabled-status-label" placeholder="当前不可更改" disabled />
        </div>
      </div>
      <p className="ds-note">
        输入和选择统一使用 32px 默认高度。必填或格式错误在表单中查看。
      </p>
    </section>
  )
}
