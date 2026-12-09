import { useState } from 'react'
import {
  Cascader, Checkbox, CheckboxGroup, DatePicker, Input, InputNumber, Radio, RadioGroup, Select,
  Switch, TimePicker, TreeSelect,
} from '@douyinfe/semi-ui-19'
import { Search } from 'lucide-react'
import './design-system.css'

const categoryOptions = [
  { key: 'office', value: 'office', label: '办公文具', children: [
    { key: 'notebooks', value: 'notebooks', label: '纸品本册' },
    { key: 'pens', value: 'pens', label: '书写工具' },
  ] },
  { key: 'electronics', value: 'electronics', label: '数码配件', children: [
    { key: 'chargers', value: 'chargers', label: '充电设备' },
  ] },
]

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
        <div className="ds-field">
          <label className="ds-field__label" htmlFor="ds-demo-quantity">数字输入</label>
          <InputNumber id="ds-demo-quantity" min={0} max={999} defaultValue={12} />
        </div>
        <div className="ds-field ds-field--wide">
          <span className="ds-field__label" id="ds-demo-date-label">日期范围</span>
          <DatePicker type="dateRange" aria-labelledby="ds-demo-date-label" />
        </div>
        <div className="ds-field">
          <span className="ds-field__label" id="ds-demo-time-label">时间选择</span>
          <TimePicker format="HH:mm" aria-labelledby="ds-demo-time-label" />
        </div>
        <div className="ds-field">
          <span className="ds-field__label" id="ds-demo-tree-select-label">树形选择</span>
          <TreeSelect aria-labelledby="ds-demo-tree-select-label" placeholder="选择商品分类"
            treeData={categoryOptions} filterTreeNode showClear />
        </div>
        <div className="ds-field">
          <span className="ds-field__label" id="ds-demo-cascader-label">级联选择</span>
          <Cascader aria-labelledby="ds-demo-cascader-label" placeholder="选择完整分类路径"
            treeData={categoryOptions} showClear />
        </div>
      </div>
      <div className="ds-fields ds-choices">
        <div className="ds-field">
          <span className="ds-field__label" id="ds-demo-radio-label">可见范围</span>
          <RadioGroup aria-labelledby="ds-demo-radio-label" defaultValue="internal">
            <Radio value="internal">内部</Radio>
            <Radio value="public">公开</Radio>
          </RadioGroup>
        </div>
        <div className="ds-field">
          <span className="ds-field__label" id="ds-demo-checkbox-label">通知渠道</span>
          <CheckboxGroup aria-labelledby="ds-demo-checkbox-label" defaultValue={['inbox']}>
            <Checkbox value="inbox">站内信</Checkbox>
            <Checkbox value="email">邮件</Checkbox>
          </CheckboxGroup>
        </div>
        <div className="ds-field">
          <span className="ds-field__label" id="ds-demo-switch-label">自动通知</span>
          <Switch aria-labelledby="ds-demo-switch-label" defaultChecked />
        </div>
      </div>
      <p className="ds-note">
        输入和选择统一使用 32px 默认高度。必填或格式错误在表单中查看。
      </p>
    </section>
  )
}
