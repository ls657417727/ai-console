"use client"

import { create } from 'zustand'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { useTranslation } from 'react-i18next'

interface ConfirmOptions {
  title?: React.ReactNode
  desc: React.JSX.Element | string
  confirmText?: React.ReactNode
  cancelBtnText?: React.ReactNode
  secondaryActionText?: React.ReactNode
  destructive?: boolean
  secondaryActionDestructive?: boolean
  disabled?: boolean
  className?: string
  // 支持异步回调
  onOk?: () => Promise<void> | void
  onSecondaryAction?: () => Promise<void> | void
  onCancel?: () => void
}

interface ConfirmState {
  isOpen: boolean
  isLoading: boolean
  isSecondaryLoading: boolean
  options: ConfirmOptions
  confirm: (options: ConfirmOptions) => void
  close: () => void
  setLoading: (loading: boolean) => void
  setSecondaryLoading: (loading: boolean) => void
}

const useConfirmStore = create<ConfirmState>((set) => ({
  isOpen: false,
  isLoading: false,
  isSecondaryLoading: false,
  options: { desc: '' },
  confirm: (options) =>
    set({
      isOpen: true,
      options,
      isLoading: false,
      isSecondaryLoading: false,
    }),
  close: () => set({ isOpen: false }),
  setLoading: (isLoading) => set({ isLoading }),
  setSecondaryLoading: (isSecondaryLoading) => set({ isSecondaryLoading }),
}))

export function ConfirmGlobalProvider() {
  const {
    isOpen,
    isLoading,
    isSecondaryLoading,
    options,
    close,
    setLoading,
    setSecondaryLoading,
  } = useConfirmStore()
  const { t } = useTranslation()

  const handleConfirmClick = async () => {
    if (!options.onOk) {
      close()
      return
    }
    // 自动处理 Loading 状态
    try {
      const result = options.onOk()
      // 如果是 Promise，等待它完成
      if (result instanceof Promise) {
        setLoading(true)
        await result
        // 成功后关闭
        close()
      } else {
        // 同步函数直接关闭
        close()
      }
    } catch (error) {
      console.error('Confirm action failed:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSecondaryActionClick = async () => {
    if (!options.onSecondaryAction) {
      close()
      return
    }

    try {
      const result = options.onSecondaryAction()
      if (result instanceof Promise) {
        setSecondaryLoading(true)
        await result
        close()
      } else {
        close()
      }
    } catch (error) {
      console.error('Confirm secondary action failed:', error)
    } finally {
      setSecondaryLoading(false)
    }
  }

  const handleCancelClick = () => {
    options.onCancel?.()
    close()
  }

  return (
    <ConfirmDialog
      open={isOpen}
      onOpenChange={(open) => !open && handleCancelClick()} // 处理点击遮罩关闭的情况
      title={options.title || t('common.tip')} // 提供默认标题
      desc={options.desc}
      isLoading={isLoading}
      secondaryActionLoading={isSecondaryLoading}
      disabled={options.disabled}
      destructive={options.destructive}
      secondaryActionText={options.secondaryActionText}
      secondaryActionDestructive={options.secondaryActionDestructive}
      confirmText={options.confirmText}
      cancelBtnText={options.cancelBtnText}
      className={options.className}
      // 这里的 handleConfirm 对应 ConfirmDialog 的 prop
      handleSecondaryAction={handleSecondaryActionClick}
      handleConfirm={handleConfirmClick}
    />
  )
}
// 导出 Hook
export function useConfirm() {
  const confirm = useConfirmStore((state) => state.confirm)
  const close = useConfirmStore((state) => state.close)

  return {
    confirm,
    close,
  }
}
