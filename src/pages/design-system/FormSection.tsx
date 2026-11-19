import { useRef, useState } from 'react'
import { Button, Form, Toast } from '@douyinfe/semi-ui-19'

interface DemoFormValues {
  name: string
  owner: string
  email: string
  remark?: string
}

export function FormSection() {
  const [submitCount, setSubmitCount] = useState(0)
  const formApiRef = useRef<{ reset: () => void } | null>(null)

  const handleSubmit = (values: DemoFormValues) => {
    setSubmitCount((count) => count + 1)
    Toast.success(`提交成功（演示）· ${values.name}`)
  }

  return (
    <section className="ds-section" aria-labelledby="ds-form-title">
      <h2 className="ds-section__title" id="ds-form-title">
        表单
      </h2>
      <div className="ds-form-wrap">
        <Form<DemoFormValues>
          getFormApi={(api) => {
            formApiRef.current = api
          }}
          onSubmit={handleSubmit}
        >
          <Form.Input
            field="name"
            label="名称"
            placeholder="请输入名称"
            rules={[{ required: true, message: '请输入名称' }]}
          />
          <Form.Select
            field="owner"
            label="负责人"
            placeholder="请选择负责人"
            optionList={[
              { value: 'owner-a', label: '负责人甲' },
              { value: 'owner-b', label: '负责人乙' },
              { value: 'owner-c', label: '负责人丙' },
            ]}
            rules={[{ required: true, message: '请选择负责人' }]}
          />
          <Form.Input
            field="email"
            label="邮箱"
            placeholder="请输入邮箱"
            rules={[
              { required: true, message: '请输入邮箱' },
              { pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: '请输入有效的邮箱地址' },
            ]}
          />
          <Form.TextArea
            field="remark"
            label="备注"
            placeholder="选填，不超过 100 字"
            maxCount={100}
          />
          <div className="ds-row ds-form-actions">
            <Button type="primary" theme="solid" htmlType="submit">
              提交
            </Button>
            <Button
              onClick={() => {
                formApiRef.current?.reset()
              }}
            >
              重置
            </Button>
            {submitCount > 0 ? (
              <span className="ds-note" role="status">
                已提交 {submitCount} 次（仅演示）
              </span>
            ) : null}
          </div>
        </Form>
      </div>
      <p className="ds-note">
        标签置于控件上方，必填项在标签内标记；错误提示紧贴对应控件显示，使用可读文字说明原因。提交与重置只产生演示反馈。
      </p>
    </section>
  )
}
