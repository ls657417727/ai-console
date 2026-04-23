'use client'

import type { ReactNode } from 'react'
import { useEffect, useState, useSyncExternalStore } from 'react'
import {
  BellIcon,
  CircleCheckIcon,
  CircleXIcon,
  InfoIcon,
  Loader2Icon,
  TriangleAlertIcon,
} from 'lucide-react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'
import {
  type ToastOptions,
  type ToastRecord,
  type ToastType,
  toastStore,
} from './sonner-store'

export type { ToastOptions, ToastType } from './sonner-store'

export type ToasterProps = {
  className?: string
  duration?: number
  position?: string
  richColors?: boolean
}

type PromiseToastInput<TValue> =
  | ReactNode
  | ToastOptions
  | ((value: TValue) => ReactNode | ToastOptions)

type PromiseToastOptions<TValue> = {
  error?: PromiseToastInput<unknown>
  loading?: PromiseToastInput<void>
  success?: PromiseToastInput<TValue>
}

type NormalizedPromiseToast = {
  message?: ReactNode
  options: ToastOptions
}

function getToastIcon(type: ToastType) {
  const className = 'size-11'

  switch (type) {
    case 'success':
      return <CircleCheckIcon className={className} strokeWidth={2.25} />
    case 'error':
      return <CircleXIcon className={className} strokeWidth={2.25} />
    case 'warning':
      return <TriangleAlertIcon className={className} strokeWidth={2.25} />
    case 'info':
      return <InfoIcon className={className} strokeWidth={2.25} />
    case 'loading':
      return (
        <Loader2Icon
          className={`${className} animate-spin`}
          strokeWidth={2.25}
        />
      )
    default:
      return <BellIcon className={className} strokeWidth={2.25} />
  }
}

function isToastOptions(value: unknown): value is ToastOptions {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false
  }

  if ('$$typeof' in value) {
    return false
  }

  return (
    'closeButton' in value ||
    'description' in value ||
    'duration' in value ||
    'icon' in value ||
    'id' in value ||
    'title' in value ||
    'type' in value ||
    'variant' in value
  )
}

function normalizePromiseInput<TValue>(
  input: PromiseToastInput<TValue> | undefined,
  value: TValue,
  fallbackType: ToastType
): NormalizedPromiseToast | null {
  if (!input) {
    return null
  }

  const resolved = typeof input === 'function' ? input(value) : input

  if (
    typeof resolved === 'string' ||
    typeof resolved === 'number' ||
    typeof resolved === 'boolean' ||
    resolved === null ||
    Array.isArray(resolved)
  ) {
    return {
      message: resolved,
      options: { type: fallbackType } satisfies ToastOptions,
    }
  }

  if (isToastOptions(resolved)) {
    return {
      message: resolved.title,
      options: {
        ...resolved,
        type: resolved.type || fallbackType,
      } satisfies ToastOptions,
    }
  }

  return {
    message: resolved,
    options: { type: fallbackType } satisfies ToastOptions,
  }
}

function showToast(message?: ReactNode, options: ToastOptions = {}) {
  return toastStore.show(message, options)
}

type ToastFn = ((message?: ReactNode, options?: ToastOptions) => string) & {
  dismiss: (id?: string) => void
  error: (message?: ReactNode, options?: ToastOptions) => string
  info: (message?: ReactNode, options?: ToastOptions) => string
  loading: (message?: ReactNode, options?: ToastOptions) => string
  promise: <TValue>(
    promise: Promise<TValue>,
    options: PromiseToastOptions<TValue>
  ) => Promise<TValue>
  success: (message?: ReactNode, options?: ToastOptions) => string
  warning: (message?: ReactNode, options?: ToastOptions) => string
}

const toast = Object.assign(
  (message?: ReactNode, options?: ToastOptions) => showToast(message, options),
  {
    dismiss: (id?: string) => {
      toastStore.dismiss(id)
    },
    error: (message?: ReactNode, options?: ToastOptions) =>
      showToast(message, { ...options, type: 'error' }),
    info: (message?: ReactNode, options?: ToastOptions) =>
      showToast(message, { ...options, type: 'info' }),
    loading: (message?: ReactNode, options?: ToastOptions) =>
      showToast(message, {
        ...options,
        duration: options?.duration ?? 0,
        type: 'loading',
      }),
    async promise<TValue>(
      promise: Promise<TValue>,
      options: PromiseToastOptions<TValue>
    ) {
      const loadingState = normalizePromiseInput(
        options.loading,
        undefined,
        'loading'
      )
      const loadingId = loadingState
        ? showToast(loadingState.message, {
            ...loadingState.options,
            duration: 0,
            type: 'loading',
          })
        : undefined

      try {
        const result = await promise
        if (loadingId) {
          toastStore.dismiss(loadingId)
        }

        const successState = normalizePromiseInput(
          options.success,
          result,
          'success'
        )
        if (successState) {
          showToast(successState.message, successState.options)
        }

        return result
      } catch (error) {
        if (loadingId) {
          toastStore.dismiss(loadingId)
        }

        const errorState = normalizePromiseInput(options.error, error, 'error')
        if (errorState) {
          showToast(errorState.message, errorState.options)
        }

        throw error
      }
    },
    success: (message?: ReactNode, options?: ToastOptions) =>
      showToast(message, { ...options, type: 'success' }),
    warning: (message?: ReactNode, options?: ToastOptions) =>
      showToast(message, { ...options, type: 'warning' }),
  }
) as ToastFn

function ToastCard({ toast: current }: { toast: ToastRecord }) {
  const icon = current.icon ?? getToastIcon(current.type)
  const showTitle =
    current.title !== undefined &&
    current.title !== null &&
    current.title !== ''
  const showDescription =
    current.description !== undefined &&
    current.description !== null &&
    current.description !== ''
  const [entered, setEntered] = useState(false)

  useEffect(() => {
    setEntered(false)
    const frameId = window.requestAnimationFrame(() => {
      setEntered(true)
    })

    return () => {
      window.cancelAnimationFrame(frameId)
    }
  }, [current.id])

  const isActive = current.visible && entered
  const isTextOnly = !current.showIcon

  return (
    <div
      aria-live='polite'
      className={cn(
        'pointer-events-none inline-flex w-fit max-w-[min(calc(100vw-4rem),260px)] flex-col justify-center rounded-[22px] bg-[rgba(58,58,58,0.8)] p-6 text-center text-white shadow-[0_18px_48px_rgba(15,23,42,0.2)] backdrop-blur-[14px] transition-all duration-180 ease-out',
        current.showIcon ? 'min-h-[156px] min-w-[156px]' : 'min-w-[112px]',
        isActive
          ? 'translate-y-0 scale-100 opacity-100'
          : 'translate-y-1.5 scale-[0.96] opacity-0'
      )}
      role={
        current.type === 'error' || current.type === 'warning'
          ? 'alert'
          : 'status'
      }
    >
      {isTextOnly ? (
        <div className='grid w-full place-items-center'>
          {showTitle ? (
            <div className='text-[16px] leading-5 font-medium break-words whitespace-pre-line'>
              {current.title}
            </div>
          ) : null}

          {showDescription ? (
            <div
              className={cn(
                'break-words whitespace-pre-line text-white/88',
                showTitle
                  ? 'mt-2 text-[14px] leading-5'
                  : 'text-[16px] leading-5 font-medium text-white'
              )}
            >
              {current.description}
            </div>
          ) : null}
        </div>
      ) : (
        <div className='flex w-full translate-y-0.5 flex-col items-center justify-center gap-3.5'>
          <div className='flex items-center justify-center text-white'>
            {icon}
          </div>

          {showTitle ? (
            <div className='text-[16px] leading-5 font-medium break-words whitespace-pre-line'>
              {current.title}
            </div>
          ) : null}

          {showDescription ? (
            <div
              className={cn(
                'text-[14px] leading-6 break-words whitespace-pre-line text-white/88',
                showTitle
                  ? 'mt-1.5'
                  : 'text-[16px] leading-5 font-medium text-white'
              )}
            >
              {current.description}
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}

const Toaster = ({ className }: ToasterProps) => {
  const { current } = useSyncExternalStore(
    toastStore.subscribe,
    toastStore.getSnapshot,
    toastStore.getSnapshot
  )
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted || !current) {
    return null
  }

  return createPortal(
    <div
      className={cn(
        'pointer-events-none fixed inset-0 z-[9999] flex items-center justify-center px-6',
        className
      )}
    >
      <ToastCard toast={current} />
    </div>,
    document.body
  )
}

export { toast, Toaster }
