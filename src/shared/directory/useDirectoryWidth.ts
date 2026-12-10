import { useLayoutEffect, useRef, useState } from 'react'

export function useDirectoryWidth() {
  const sectionRef = useRef<HTMLElement>(null)
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const section = sectionRef.current
    if (!section) return
    const measure = () => setWidth(section.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(section)
    return () => observer.disconnect()
  }, [])
  return { sectionRef, width }
}
