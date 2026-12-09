import { useState } from 'react'
import { Breadcrumb, Button, Descriptions, Steps, Tabs, Tree } from '@douyinfe/semi-ui-19'
import { Link } from 'react-router-dom'

const departmentTree = [
  { key: 'operations', label: '运营部', children: [
    { key: 'merchandising', label: '商品组' },
    { key: 'inventory', label: '库存组' },
  ] },
  { key: 'support', label: '客服部' },
]

const stepTitles = ['填写资料', '核对信息', '提交申请']

export function NavigationSection() {
  const [currentStep, setCurrentStep] = useState(1)

  return (
    <section className="ds-section ds-section--stack" aria-labelledby="ds-navigation-title">
      <h2 className="ds-section__title" id="ds-navigation-title">导航与层级</h2>
      <div className="ds-example">
        <h3 className="ds-example__title">面包屑</h3>
        <Breadcrumb aria-label="示例面包屑">
          <Breadcrumb.Item><Link to="/">工作台</Link></Breadcrumb.Item>
          <Breadcrumb.Item>设计系统</Breadcrumb.Item>
        </Breadcrumb>
      </div>
      <div className="ds-example">
        <h3 className="ds-example__title">页签与详情</h3>
        <Tabs defaultActiveKey="details">
          <Tabs.TabPane tab="基本信息" itemKey="details">
            <Descriptions align="left" data={[
              { key: '商品名称', value: '陶瓷咖啡杯' },
              { key: '商品编号', value: 'DEMO-001' },
              { key: '库存', value: '24 件' },
            ]} />
          </Tabs.TabPane>
          <Tabs.TabPane tab="操作记录" itemKey="history">
            <p className="ds-example__hint">录入初始库存 24 件。</p>
          </Tabs.TabPane>
        </Tabs>
      </div>
      <div className="ds-example">
        <h3 className="ds-example__title">步骤条</h3>
        <Steps current={currentStep} size="small" aria-label="申请进度">
          {stepTitles.map((title) => <Steps.Step key={title} title={title} />)}
        </Steps>
        <div className="ds-row">
          <Button disabled={currentStep === 0} onClick={() => setCurrentStep((step) => step - 1)}>上一步</Button>
          <Button disabled={currentStep === stepTitles.length - 1}
            onClick={() => setCurrentStep((step) => step + 1)}>下一步</Button>
        </div>
      </div>
      <div className="ds-example">
        <h3 className="ds-example__title">树形控件</h3>
        <Tree treeData={departmentTree} defaultExpandedKeys={['operations']} />
      </div>
    </section>
  )
}
