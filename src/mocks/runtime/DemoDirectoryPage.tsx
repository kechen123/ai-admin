import type { ReactNode } from 'react'
import { Banner } from '@douyinfe/semi-ui-19'
import { isDemoDataEnabled } from './demoRuntime'
import { useDemoMocking } from './useDemoMocking'

interface DemoDirectoryPageProps {
  entity: string
  children: ReactNode
}

function DemoDirectory({ entity, children }: DemoDirectoryPageProps) {
  const ready = useDemoMocking()
  if (ready) return children
  return <DirectoryAvailability entity={entity} starting={ready === undefined} />
}

function DirectoryAvailability({ entity, starting }: { entity: string; starting?: boolean }) {
  return (
    <>
      <header className="page__header"><h1 className="page__title">{entity}管理</h1></header>
      {starting ? <p role="status">正在启动演示数据服务…</p> : (
        <Banner type={isDemoDataEnabled ? 'warning' : 'info'} closeIcon={null}
          description={isDemoDataEnabled
            ? '演示数据服务启动失败。请检查浏览器是否允许注册 Service Worker，然后刷新页面。'
            : `${entity}列表在演示模式中可用。请运行 npm run dev，或执行 npm run build:demo 后预览。`} />
      )}
    </>
  )
}

export function DemoDirectoryPage({ entity, children }: DemoDirectoryPageProps) {
  return (
    <div className="page directory-page">
      {isDemoDataEnabled ? <DemoDirectory entity={entity}>{children}</DemoDirectory> : <DirectoryAvailability entity={entity} />}
    </div>
  )
}
