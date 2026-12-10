import { useEffect, useState } from 'react'
import { startDemoMocking } from './demoRuntime'

export function useDemoMocking() {
  const [ready, setReady] = useState<boolean>()

  useEffect(() => {
    let active = true
    void startDemoMocking().then((started) => {
      if (active) {
        setReady(started)
      }
    })
    return () => {
      active = false
    }
  }, [])

  return ready
}
