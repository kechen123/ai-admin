export const isDemoDataEnabled = import.meta.env.DEV
  || import.meta.env.MODE === 'demo'
  || import.meta.env.MODE === 'pages'

let mockingReady: Promise<boolean> | undefined

export function startDemoMocking(): Promise<boolean> {
  if (!isDemoDataEnabled) {
    return Promise.resolve(false)
  }

  mockingReady ??= import('./browser')
    .then(({ worker }) => worker.start({
      onUnhandledFrame: 'bypass',
      serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
    }))
    .then(() => true)
    .catch((error: unknown) => {
      console.error('演示数据服务启动失败', error)
      return false
    })

  return mockingReady
}
