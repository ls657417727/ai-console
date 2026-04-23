import { useEffect, useRef, type DependencyList } from 'react'

// 延迟执行 effect，第一次渲染不执行
export function useLazyEffect(effect: () => void, deps: DependencyList) {
  const firstLoadRef = useRef(true)
  useEffect(() => {
    if (firstLoadRef.current) {
      firstLoadRef.current = false
      return
    }
    effect()
  }, deps)
}
