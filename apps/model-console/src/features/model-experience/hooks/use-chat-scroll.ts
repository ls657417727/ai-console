import { useCallback, useEffect, useRef, useState, type DependencyList } from 'react'

export function useChatScroll(
  deps: DependencyList = [],
  threshold = 24,
  options?: { forceFollowBottom?: boolean }
) {
  const forceFollowBottom = options?.forceFollowBottom ?? false
  const viewportRef = useRef<HTMLDivElement>(null)
  const shouldAutoScrollRef = useRef(true)
  const followRafRef = useRef<number | null>(null)
  const [showScrollButton, setShowScrollButton] = useState(false)

  const updateScrollState = useCallback(() => {
    const node = viewportRef.current
    if (!node) return
    const distanceToBottom = node.scrollHeight - node.scrollTop - node.clientHeight
    if (forceFollowBottom) {
      shouldAutoScrollRef.current = true
      setShowScrollButton(false)
      return
    }
    shouldAutoScrollRef.current = distanceToBottom <= threshold * 2
    setShowScrollButton(distanceToBottom > threshold)
  }, [forceFollowBottom, threshold])

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    const node = viewportRef.current
    if (!node) return
    shouldAutoScrollRef.current = true
    setShowScrollButton(false)
    node.scrollTo({ top: node.scrollHeight, behavior })
  }, [])

  const followBottom = useCallback((behavior: ScrollBehavior = 'auto') => {
    shouldAutoScrollRef.current = true
    scrollToBottom(behavior)
  }, [scrollToBottom])

  const scheduleFollowBottom = useCallback(() => {
    if (followRafRef.current !== null) return
    followRafRef.current = window.requestAnimationFrame(() => {
      followRafRef.current = null
      if (!forceFollowBottom && !shouldAutoScrollRef.current) return
      scrollToBottom('auto')
    })
  }, [forceFollowBottom, scrollToBottom])

  useEffect(() => {
    const node = viewportRef.current
    if (!node) return
    node.addEventListener('scroll', updateScrollState)
    return () => node.removeEventListener('scroll', updateScrollState)
  }, [updateScrollState])

  useEffect(() => {
    const node = viewportRef.current
    if (!node) return

    const mutationObserver = new MutationObserver(() => {
      scheduleFollowBottom()
    })

    mutationObserver.observe(node, {
      childList: true,
      subtree: true,
      characterData: true,
    })

    const resizeObserver = new ResizeObserver(() => {
      scheduleFollowBottom()
    })

    const contentNode = node.firstElementChild
    if (contentNode instanceof HTMLElement) {
      resizeObserver.observe(contentNode)
    }

    return () => {
      mutationObserver.disconnect()
      resizeObserver.disconnect()
      if (followRafRef.current !== null) {
        window.cancelAnimationFrame(followRafRef.current)
        followRafRef.current = null
      }
    }
  }, [scheduleFollowBottom])

  useEffect(() => {
    scheduleFollowBottom()
  }, [...deps, scheduleFollowBottom])

  return {
    viewportRef,
    showScrollButton,
    scrollToBottom,
    followBottom,
  }
}
