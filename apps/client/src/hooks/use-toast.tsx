// hooks/useToast.ts
import type { ReactNode } from 'react';
import type React from 'react';
import { toast, toast as Toast, type ToastT } from 'sonner';
type Config = Partial<ToastT> & {
  variant?: ToastT['type'] //兼容
}
export const useToast = () => {
  const message = (config: Config) => {
    const _config = {
      ...config,
      type: config.type || config.variant || 'default',
      description: typeof config.description === 'object' ?
        (config.description as [])?.map((item: string | ReactNode) => <div>{item}</div>)
        : config.description
    }
    Toast(config.title, {
      closeButton: false,
      ..._config,
    })
  }
  const toast = {
    success: (message: string, data?: Config) => {
      Toast.success(message, data);
    },
    error: (message: string, data?: Config) => {
      Toast.error(message, data);
    },
    warning: (message: string, data?: Config) => {
      Toast.warning(message, data);
    },
    info: (message: string, data?: Config) => {
      Toast.info(message, data);
    },
    // ✅ 手动包装 promise，只返回原始 Promise
    promise: (promise: Promise<any>, options: any) => {
      Toast.promise(promise, options);
      return promise; // 返回原始 Promise<T>，不带 toastId
    },
  }
  return {
    message,
    toast
  }
};
