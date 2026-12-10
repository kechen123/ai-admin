import { useEffect, useId, useRef, useState } from 'react'
import { Banner, Button, Form } from '@douyinfe/semi-ui-19'
import type { FormApi } from '@douyinfe/semi-ui-19/lib/es/form'
import { Eye, EyeOff } from 'lucide-react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/app/auth/authContext'
import { sanitizeRedirect } from '@/app/auth/session'
import { isDemoDataEnabled } from '@/mocks/runtime/demoRuntime'
import { demoAccounts } from '@/mocks/auth/authAccounts'
import './login.css'

interface LoginValues {
  account: string
  password: string
}

/** 独立登录页：Semi 表单 + 演示账号快捷入口，演示构建校验会话，普通构建说明启用方式 */
export function LoginPage() {
  const { status, note, login, retryRestore } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const target = sanitizeRedirect(params.get('redirect'))
  const formId = useId()
  const formRef = useRef<FormApi<LoginValues>>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const [submitting, setSubmitting] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)

  useEffect(() => {
    bodyRef.current?.querySelector('input')?.focus({ preventScroll: true })
  }, [status])

  if (status === 'authenticated') return <Navigate to={target} replace />

  const noteBanner = note === 'expired'
    ? <Banner type="warning" closeIcon={null} description="演示会话已过期，请重新登录。" />
    : note === 'invalid'
      ? <Banner type="warning" closeIcon={null} description="登录状态已失效，请重新登录。" />
      : null

  if (!isDemoDataEnabled) {
    return (
      <div className="login-page">
        <section className="login-card" aria-label="登录">
          <h1 className="login-card__title">登录后台工作台</h1>
          <p className="login-card__desc">当前为普通构建，未启用演示数据拦截。</p>
          <Banner type="info" closeIcon={null}
            description="如需启用演示模式（登录与演示数据），请运行 npm run dev，或执行 npm run build:demo 后预览。" />
          <Link className="login-card__link" to="/">返回首页</Link>
        </section>
      </div>
    )
  }

  if (status === 'starting' || status === 'restore-failed') {
    return (
      <div className="login-page">
        <section className="login-card" aria-label="登录">
          <h1 className="login-card__title">登录后台工作台</h1>
          <p role="status" className="auth-screen__state">
            {status === 'restore-failed' ? '会话恢复失败，可能是网络波动。' : '正在初始化演示数据服务…'}
          </p>
          {status === 'restore-failed' ? (
            <Button type="primary" theme="solid" onClick={retryRestore}>重试</Button>
          ) : null}
        </section>
      </div>
    )
  }

  if (status === 'mock-failed') {
    return (
      <div className="login-page">
        <section className="login-card" aria-label="登录">
          <h1 className="login-card__title">登录后台工作台</h1>
          <p className="login-card__desc">无法建立演示会话。</p>
          <Banner type="warning" closeIcon={null}
            description="演示数据服务启动失败。请检查浏览器是否允许注册 Service Worker，然后刷新页面。" />
          <Button className="login-card__submit" onClick={() => window.location.reload()}>刷新页面</Button>
        </section>
      </div>
    )
  }

  return (
    <div className="login-page">
      <section className="login-card" aria-label="登录">
        <h1 className="login-card__title">登录后台工作台</h1>
        <p className="login-card__desc">使用演示账号进入系统管理演示环境。</p>
        {noteBanner}
        {failure ? <Banner type="danger" closeIcon={null} description={failure} /> : null}
        <Form<LoginValues>
          id={formId}
          initValues={{ account: '', password: '' }}
          disabled={submitting}
          getFormApi={(api) => { formRef.current = api }}
          onSubmit={(values) => {
            if (submitting) return
            setSubmitting(true)
            setFailure(null)
            void login(values.account.trim(), values.password)
              .then(() => navigate(target, { replace: true }))
              .catch((error: unknown) => {
                setFailure(error instanceof Error ? error.message : '登录失败，请重试。')
                setSubmitting(false)
              })
          }}
        >
          <div ref={bodyRef} className="login-card__form">
            <Form.Input field="account" label="账号" placeholder="请输入演示账号"
              autoComplete="username" showClear
              rules={[{ required: true, message: '请输入演示账号。' }]} />
            <Form.Input field="password" label="密码" placeholder="请输入密码"
              type={revealed ? 'text' : 'password'} autoComplete="current-password"
              suffix={<Button theme="borderless" type="tertiary" size="small" disabled={submitting}
                aria-label={revealed ? '隐藏密码' : '显示密码'} aria-pressed={revealed}
                icon={revealed ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                onClick={() => setRevealed((previous) => !previous)} />}
              rules={[{ required: true, message: '请输入密码。' }]} />
            <Button className="login-card__submit" type="primary" theme="solid" htmlType="submit"
              form={formId} loading={submitting} disabled={submitting}>登录</Button>
          </div>
        </Form>
        {target !== '/' ? <p className="login-card__redirect">登录后将返回：{target}</p> : null}
        <div className="login-demo">
          <p className="login-demo__title">演示账号入口（账号与密码仅用于演示，点击快速填入）</p>
          <div className="login-demo__list">
            {demoAccounts.map((account) => (
              <button key={account.login} type="button" className="login-demo__item" disabled={submitting}
                onClick={() => {
                  setFailure(null)
                  formRef.current?.setValue('account', account.login)
                  formRef.current?.setValue('password', account.password)
                }}>
                <span className="login-demo__label">{account.label}</span>
                <span className="login-demo__hint">{account.login} / {account.password} · {account.hint}</span>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
