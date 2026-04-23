// hooks/useToast.ts
import type { ReactNode } from 'react';
import { toast as Toast, type ToastT } from 'sonner';
import { CheckCircleIcon, InfoIcon, SpinnerGapIcon, WarningCircleIcon, XCircleIcon } from '@phosphor-icons/react';
type Config = Partial<ToastT> & {
  variant?: ToastT['type'] //兼容
}

const TOAST_ICONS = {
  success: <CheckCircleIcon size={16} weight="duotone" className="text-success" />,
  error: <XCircleIcon size={16} weight="duotone" className="text-error" />,
  warning: <WarningCircleIcon size={16} weight="duotone" className="text-warning" />,
  info: <InfoIcon size={16} weight="duotone" className="text-info" />,
  loading: <SpinnerGapIcon size={16} weight="duotone" className="animate-spin text-primary" />,
} as const;

const resolveToastIcon = (type?: ToastT['type'], icon?: ReactNode): ReactNode | undefined => {
  if (icon) return icon;
  if (!type) return undefined;
  return type in TOAST_ICONS ? TOAST_ICONS[type as keyof typeof TOAST_ICONS] : undefined;
};

export const useToast = () => {
  const message = (config: Config) => {
    const type = config.type || config.variant || 'default'
    const _config = {
      ...config,
      type,
      description: typeof config.description === 'object' ?
        (config.description as [])?.map((item: string | ReactNode) => <div>{item}</div>)
        : config.description
    }
    Toast(config.title, {
      closeButton: false,
      ..._config,
      icon: resolveToastIcon(type, _config.icon),
    })
  }
  const toast = {
    success: (message: string, data?: Config) => {
      Toast.success(message, {
        ...data,
        icon: resolveToastIcon('success', data?.icon),
      });
    },
    error: (message: string, data?: Config) => {
      Toast.error(message, {
        ...data,
        icon: resolveToastIcon('error', data?.icon),
      });
    },
    warning: (message: string, data?: Config) => {
      Toast.warning(message, {
        ...data,
        icon: resolveToastIcon('warning', data?.icon),
      });
    },
    info: (message: string, data?: Config) => {
      Toast.info(message, {
        ...data,
        icon: resolveToastIcon('info', data?.icon),
      });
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
