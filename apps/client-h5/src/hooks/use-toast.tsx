import type { ReactNode } from 'react'
import {
  toast as Toast,
  type ToastOptions,
  type ToastType,
} from '@/components/ui/sonner'

type Config = ToastOptions & {
  variant?: ToastType
}

export const useToast = () => {
  const message = (config: Config) => {
    const nextConfig = {
      ...config,
      type: config.type || config.variant || 'default',
      description:
        typeof config.description === 'object'
          ? (config.description as Array<string | ReactNode>).map(
              (item, index) => <div key={index}>{item}</div>
            )
          : config.description,
    }

    Toast(config.title, {
      closeButton: false,
      ...nextConfig,
    })
  }

  return {
    message,
    toast: {
      error: (messageText: string, data?: Config) => {
        Toast.error(messageText, data)
      },
      info: (messageText: string, data?: Config) => {
        Toast.info(messageText, data)
      },
      promise: <T,>(
        promise: Promise<T>,
        options: Parameters<typeof Toast.promise>[1]
      ) => {
        Toast.promise(promise, options)
        return promise
      },
      success: (messageText: string, data?: Config) => {
        Toast.success(messageText, data)
      },
      warning: (messageText: string, data?: Config) => {
        Toast.warning(messageText, data)
      },
    },
  }
}
