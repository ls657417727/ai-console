import type { ReactNode } from 'react'

export type ToastType =
  | 'default'
  | 'success'
  | 'info'
  | 'warning'
  | 'error'
  | 'loading'

export type ToastOptions = {
  closeButton?: boolean
  description?: ReactNode
  duration?: number
  icon?: ReactNode | null
  id?: string
  title?: ReactNode
  type?: ToastType
  variant?: ToastType
}

export type ToastRecord = {
  description?: ReactNode
  duration: number
  icon?: ReactNode | null
  id: string
  showIcon: boolean
  title?: ReactNode
  type: ToastType
  visible: boolean
}

export type ToastStoreSnapshot = {
  current: ToastRecord | null
}

type Listener = () => void

export const DEFAULT_TOAST_DURATION = 2200
export const TOAST_EXIT_DURATION = 220

let toastId = 0

export function resolveToastType(options?: ToastOptions): ToastType {
  return options?.type || options?.variant || 'default'
}

export function createToastRecord(
  message?: ReactNode,
  options: ToastOptions = {}
): ToastRecord {
  const type = resolveToastType(options)
  const hasCustomIcon = options.icon !== undefined

  return {
    description: options.description,
    duration: options.duration ?? DEFAULT_TOAST_DURATION,
    icon: options.icon,
    id: options.id ?? `toast-${Date.now()}-${toastId++}`,
    showIcon: hasCustomIcon ? options.icon !== null : type !== 'default',
    title: options.title ?? message,
    type,
    visible: true,
  }
}

export function createToastStore() {
  let snapshot: ToastStoreSnapshot = { current: null }
  let dismissTimer: ReturnType<typeof setTimeout> | null = null
  let cleanupTimer: ReturnType<typeof setTimeout> | null = null
  const listeners = new Set<Listener>()

  const notify = () => {
    listeners.forEach((listener) => listener())
  }

  const setSnapshot = (nextSnapshot: ToastStoreSnapshot) => {
    snapshot = nextSnapshot
    notify()
  }

  const clearTimers = () => {
    if (dismissTimer) {
      clearTimeout(dismissTimer)
      dismissTimer = null
    }

    if (cleanupTimer) {
      clearTimeout(cleanupTimer)
      cleanupTimer = null
    }
  }

  const scheduleDismiss = (record: ToastRecord) => {
    if (record.duration <= 0) {
      return
    }

    dismissTimer = setTimeout(() => {
      dismiss(record.id)
    }, record.duration)
  }

  const show = (message?: ReactNode, options: ToastOptions = {}) => {
    clearTimers()
    const record = createToastRecord(message, options)
    setSnapshot({ current: record })
    scheduleDismiss(record)
    return record.id
  }

  const dismiss = (id?: string) => {
    const current = snapshot.current
    if (!current) {
      return
    }
    if (id && current.id !== id) {
      return
    }

    clearTimers()
    setSnapshot({
      current: {
        ...current,
        visible: false,
      },
    })

    cleanupTimer = setTimeout(() => {
      if (snapshot.current?.id === current.id) {
        setSnapshot({ current: null })
      }
    }, TOAST_EXIT_DURATION)
  }

  const clear = () => {
    clearTimers()
    setSnapshot({ current: null })
  }

  return {
    clear,
    dismiss,
    getSnapshot: () => snapshot,
    show,
    subscribe: (listener: Listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}

export const toastStore = createToastStore()
