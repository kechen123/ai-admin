import { Button, Toast } from '@douyinfe/semi-ui-19'

function demoFeedback(text: string) {
  Toast.info(text)
}

export function ActionsSection() {
  return (
    <section className="ds-section ds-section--wide" aria-labelledby="ds-actions-title">
      <h2 className="ds-section__title" id="ds-actions-title">
        操作
      </h2>
      <div className="ds-row">
        <Button type="primary" theme="solid" onClick={() => demoFeedback('主要操作（演示反馈）')}>
          主要按钮
        </Button>
        <Button onClick={() => demoFeedback('次要操作（演示反馈）')}>次要按钮</Button>
        <Button type="tertiary" theme="outline" onClick={() => demoFeedback('辅助操作（演示反馈）')}>描边按钮</Button>
        <Button type="danger" theme="solid" onClick={() => demoFeedback('危险操作（演示反馈）')}>
          危险按钮
        </Button>
        <Button disabled>禁用按钮</Button>
        <Button type="primary" theme="solid" disabled>
          禁用主要按钮
        </Button>
        <Button type="primary" theme="solid" loading>加载中</Button>
      </div>
      <p className="ds-note">
        默认控件高 34px，圆角 6px。每个区域保留一个主操作。提交期间显示加载状态，危险操作配明确的文字说明。
      </p>
    </section>
  )
}
