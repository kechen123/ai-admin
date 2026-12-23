import { useState } from 'react'
import { Avatar, Badge, Button, Notification, Progress, Skeleton, Spin, Tag } from '@douyinfe/semi-ui-19'

const recordPlaceholder = <Skeleton.Paragraph rows={2} />

export function FeedbackSection() {
  const [loading, setLoading] = useState(false)

  return (
    <section className="ds-section ds-section--stack" aria-labelledby="ds-feedback-title">
      <h2 className="ds-section__title" id="ds-feedback-title">状态与反馈</h2>
      <div className="ds-example">
        <h3 className="ds-example__title">商品状态与库存</h3>
        <div className="ds-row">
          <Tag color="green">上架</Tag>
          <Tag color="grey">下架</Tag>
          <Tag color="amber">低库存</Tag>
          <Tag color="red">缺货</Tag>
        </div>
      </div>
      <div className="ds-example">
        <h3 className="ds-example__title">头像与徽标</h3>
        <div className="ds-row">
          <Avatar size="small" color="blue" aria-label="陈若宁">陈</Avatar>
          <Badge count={3}>
            <span className="ds-badge-label">待办事项</span>
          </Badge>
        </div>
      </div>
      <div className="ds-example">
        <h3 className="ds-example__title" id="ds-demo-progress-label">导入进度</h3>
        <Progress percent={64} showInfo aria-labelledby="ds-demo-progress-label" />
      </div>
      <div className="ds-example">
        <h3 className="ds-example__title">骨架屏与加载指示</h3>
        <div className="ds-loading-preview" aria-busy={loading}>
          <Skeleton loading={loading} placeholder={recordPlaceholder}>
            <p className="ds-example__hint">最近导入了一批商品。</p>
          </Skeleton>
          <Spin spinning={loading} size="small">
            <p className="ds-example__hint">库存记录已同步。</p>
          </Spin>
        </div>
        <Button onClick={() => setLoading((current) => !current)}>{loading ? '结束加载' : '演示加载'}</Button>
      </div>
      <div className="ds-example">
        <h3 className="ds-example__title">通知</h3>
        <Button onClick={() => Notification.success({ title: '导入完成', content: '已处理 24 条示例商品记录。' })}>
          发送示例通知
        </Button>
      </div>
    </section>
  )
}
