"use client"

import * as React from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"

import { Button } from "@/components/ui/button"
import { Mask } from "@/components/ui/mask"
import { cn } from "@/lib/utils"

const Dialog = DialogPrimitive.Root

const DialogTrigger = DialogPrimitive.Trigger

const DialogPortal = DialogPrimitive.Portal

const DialogClose = DialogPrimitive.Close

/**
 * 对话框遮罩层。
 */
const DialogOverlay = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(function DialogOverlay({ className, ...props }, ref) {
  return (
    <DialogPrimitive.Overlay asChild {...props}>
      <Mask ref={ref} className={cn("z-[59] bg-black/40", className)} />
    </DialogPrimitive.Overlay>
  )
})
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName

/**
 * 对话框内容容器。
 */
const DialogContent = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(function DialogContent({ className, children, ...props }, ref) {
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={ref}
        className={cn(
          "fixed top-1/2 left-1/2 z-[60] w-[calc(100%-32px)] max-w-[360px] -translate-x-1/2 -translate-y-1/2 rounded-[20px] bg-white p-5 shadow-xl outline-none",
          "data-[state=open]:animate-in data-[state=closed]:animate-out",
          "data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0",
          "data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95",
          "duration-200",
          className
        )}
        {...props}
      >
        {children}
      </DialogPrimitive.Content>
    </DialogPortal>
  )
})
DialogContent.displayName = DialogPrimitive.Content.displayName

/**
 * 对话框头部容器。
 */
function DialogHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("flex flex-col gap-2 text-center", className)} {...props} />
  )
}

/**
 * 对话框底部容器。
 */
function DialogFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("mt-6 flex items-center justify-end gap-3", className)}
      {...props}
    />
  )
}

/**
 * 对话框标题。
 */
const DialogTitle = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(function DialogTitle({ className, ...props }, ref) {
  return (
    <DialogPrimitive.Title
      ref={ref}
      className={cn("text-lg font-semibold text-[#22262B]", className)}
      {...props}
    />
  )
})
DialogTitle.displayName = DialogPrimitive.Title.displayName

/**
 * 对话框描述。
 */
const DialogDescription = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(function DialogDescription({ className, ...props }, ref) {
  return (
    <DialogPrimitive.Description
      ref={ref}
      className={cn("text-sm leading-6 text-[#5F6873]", className)}
      {...props}
    />
  )
})
DialogDescription.displayName = DialogPrimitive.Description.displayName

/**
 * 全局弹窗槽位组件入参。
 */
interface GlobalDialogSlotProps {
  hide: () => void
  ok: () => void
  cancel: () => void
  config: GlobalDialogConfig | null
}

/**
 * 全局弹窗可渲染槽位类型。
 */
export type GlobalDialogSlot =
  | React.ReactNode
  | React.ComponentType<GlobalDialogSlotProps>

/**
 * 默认按钮区域配置。
 */
export interface GlobalDialogButtonConfig {
  className?: string
  cancelClassName?: string
  cancelText?: GlobalDialogSlot
  okClassName?: string
  okText?: GlobalDialogSlot
  showCancel?: boolean
  showOk?: boolean
}

/**
 * 全局弹窗展示配置。
 */
export interface GlobalDialogConfig {
  btn?: GlobalDialogSlot | GlobalDialogButtonConfig
  maskClosable?: boolean
  content?: GlobalDialogSlot
  contentClassName?: string
  dom?: GlobalDialogSlot
  onCancel?: () => void | boolean | Promise<void | boolean>
  onOK?: () => void | boolean | Promise<void | boolean>
  title?: GlobalDialogSlot
}

/**
 * 全局弹窗状态结构。
 */
interface DialogStoreState {
  config: GlobalDialogConfig | null
  open: boolean
}

/**
 * 全局弹窗服务接口。
 */
export interface DialogService {
  hide: () => void
  show: (config: GlobalDialogConfig) => void
}

const DEFAULT_CANCEL_TEXT = "取消"
const DEFAULT_OK_TEXT = "确定"

const dialogStore = {
  listeners: new Set<() => void>(),
  state: {
    config: null,
    open: false,
  } as DialogStoreState,
}

/**
 * 发布全局弹窗状态变更。
 */
function notifyDialogStoreListeners(): void {
  dialogStore.listeners.forEach(function notify(listener) {
    listener()
  })
}

/**
 * 更新全局弹窗状态并通知订阅者。
 */
function setDialogStoreState(nextState: DialogStoreState): void {
  dialogStore.state = nextState
  notifyDialogStoreListeners()
}

/**
 * 获取全局弹窗当前状态。
 */
function getDialogStoreState(): DialogStoreState {
  return dialogStore.state
}

/**
 * 订阅全局弹窗状态变化。
 */
function subscribeDialogStore(listener: () => void): () => void {
  dialogStore.listeners.add(listener)

  return function unsubscribeDialogStore() {
    dialogStore.listeners.delete(listener)
  }
}

/**
 * 执行全局弹窗隐藏。
 */
function hideDialog(): void {
  const currentState = getDialogStoreState()
  if (!currentState.open && !currentState.config) {
    return
  }

  setDialogStoreState({
    config: currentState.config,
    open: false,
  })
}

/**
 * 执行全局弹窗展示。
 */
function showDialog(config: GlobalDialogConfig): void {
  setDialogStoreState({
    config,
    open: true,
  })
}

/**
 * 判断 `btn` 是否为默认按钮配置对象。
 */
function isDialogButtonConfig(
  value: GlobalDialogConfig["btn"]
): value is GlobalDialogButtonConfig {
  if (!value) {
    return false
  }
  if (React.isValidElement(value) || Array.isArray(value)) {
    return false
  }
  if (typeof value === "function") {
    return false
  }
  if (typeof value !== "object") {
    return false
  }

  return (
    "cancelClassName" in value ||
    "cancelText" in value ||
    "className" in value ||
    "okClassName" in value ||
    "okText" in value ||
    "showCancel" in value ||
    "showOk" in value
  )
}

/**
 * 将槽位值渲染为可挂载的 React 节点。
 */
function renderDialogSlot(
  slot: GlobalDialogSlot | undefined,
  slotProps: GlobalDialogSlotProps
): React.ReactNode {
  if (slot === null || slot === undefined) {
    return null
  }
  if (React.isValidElement(slot)) {
    return slot
  }
  if (typeof slot === "function") {
    const SlotComponent = slot
    return <SlotComponent {...slotProps} />
  }

  return slot
}

/**
 * 运行弹窗行为回调，返回是否允许关闭弹窗。
 */
async function runDialogAction(
  action?: () => void | boolean | Promise<void | boolean>
): Promise<boolean> {
  if (!action) {
    return true
  }

  const actionResult = await action()
  return actionResult !== false
}

/**
 * 全局弹窗服务对象，可在代码中直接 `dialog.show/hide`。
 */
export const dialog: DialogService = {
  hide: hideDialog,
  show: showDialog,
}

/**
 * 将全局弹窗服务注册到浏览器对象，支持 `$dialog.show(config)` 调用。
 */
export function registerGlobalDialog(): void {
  if (typeof window === "undefined") {
    return
  }

  const globalWindow = window as Window & { $dialog: DialogService }
  globalWindow.$dialog = dialog
  ;(globalThis as typeof globalThis & { $dialog: DialogService }).$dialog = dialog
}

/**
 * 全局弹窗宿主组件，挂载一次即可响应 `$dialog` 指令。
 */
export function GlobalDialogHost() {
  const { config, open } = React.useSyncExternalStore(
    subscribeDialogStore,
    getDialogStoreState,
    getDialogStoreState
  )
  const [actionLoading, setActionLoading] = React.useState<
    "cancel" | "ok" | null
  >(null)

  /**
   * 触发取消回调并根据返回值决定是否关闭弹窗。
   */
  async function handleCancel(): Promise<void> {
    if (!config || actionLoading) {
      return
    }

    setActionLoading("cancel")
    const shouldClose = await runDialogAction(config.onCancel)
    if (shouldClose) {
      dialog.hide()
      setActionLoading(null)
      return
    }

    setActionLoading(null)
  }

  /**
   * 触发确认回调并根据返回值决定是否关闭弹窗。
   */
  async function handleOK(): Promise<void> {
    if (!config || actionLoading) {
      return
    }

    setActionLoading("ok")
    const shouldClose = await runDialogAction(config.onOK)
    if (shouldClose) {
      dialog.hide()
      setActionLoading(null)
      return
    }

    setActionLoading(null)
  }

  /**
   * 供自定义槽位调用的立即隐藏方法。
   */
  function handleHide(): void {
    if (actionLoading) {
      return
    }
    dialog.hide()
  }

  /**
   * 处理遮罩与 ESC 的关闭意图。
   */
  function handleOpenChange(nextOpen: boolean): void {
    if (nextOpen) {
      return
    }
    void handleCancel()
  }

  /**
   * 在动作执行期间阻止点击遮罩关闭。
   */
  function handleInteractOutside(event: Event): void {
    const shouldPreventClose = actionLoading || config?.maskClosable === false
    if (shouldPreventClose) {
      event.preventDefault()
    }
  }

  /**
   * 在动作执行期间阻止 ESC 关闭。
   */
  function handleEscapeKeyDown(event: KeyboardEvent): void {
    if (actionLoading) {
      event.preventDefault()
    }
  }

  /**
   * 外部槽位渲染时可使用的能力集合。
   */
  function getSlotProps(): GlobalDialogSlotProps {
    return {
      cancel: function cancelFromSlot() {
        void handleCancel()
      },
      config,
      hide: handleHide,
      ok: function okFromSlot() {
        void handleOK()
      },
    }
  }

  /**
   * 渲染默认按钮区，支持文本与 className 配置覆盖。
   */
  function renderDefaultButtons(
    buttonConfig: GlobalDialogButtonConfig,
    slotProps: GlobalDialogSlotProps
  ): React.ReactNode {
    const showCancel = buttonConfig.showCancel ?? true
    const showOk = buttonConfig.showOk ?? true

    if (!showCancel && !showOk) {
      return null
    }

    return (
      <DialogFooter className={cn("relative z-10 mt-7 justify-stretch", buttonConfig.className)}>
        {showCancel ? (
          <Button
            type="button"
            variant="outline"
            className={cn(
              "h-11 min-w-0 flex-1 rounded-full border-b3 bg-white text-[15px] font-medium text-[#475467] shadow-none hover:border-[#C5D0E0] hover:bg-[#F8FAFC]",
              buttonConfig.cancelClassName
            )}
            disabled={Boolean(actionLoading)}
            onClick={function onCancelClick() {
              void handleCancel()
            }}
          >
            {renderDialogSlot(
              buttonConfig?.cancelText ?? DEFAULT_CANCEL_TEXT,
              slotProps
            )}
          </Button>
        ) : null}

        {showOk ? (
          <Button
            type="button"
            className={cn(
              "h-11 min-w-0 flex-1 rounded-full bg-[#2F6BFF] text-[15px] font-semibold text-white shadow-none hover:bg-[#295FE3]",
              buttonConfig.okClassName
            )}
            disabled={Boolean(actionLoading)}
            onClick={function onOkClick() {
              void handleOK()
            }}
          >
            {renderDialogSlot(buttonConfig?.okText ?? DEFAULT_OK_TEXT, slotProps)}
          </Button>
        ) : null}
      </DialogFooter>
    )
  }

  /**
   * 渲染弹窗正文，优先按 `dom` 自定义覆盖。
   */
  function renderDialogBody(slotProps: GlobalDialogSlotProps): React.ReactNode {
    if (!config) {
      return null
    }

    if (config.dom) {
      return renderDialogSlot(config.dom, slotProps)
    }

    const buttonConfig = isDialogButtonConfig(config.btn) ? config.btn : {}
    const customButtons =
      config.btn && !isDialogButtonConfig(config.btn)
        ? renderDialogSlot(config.btn, slotProps)
        : null

    return (
      <div className="relative overflow-hidden px-5 pb-5 pt-6">
        {config.title ? (
          <DialogHeader className="relative z-10">
            <DialogTitle className="text-[19px] leading-7 text-[#1F2937]">
              {renderDialogSlot(config.title, slotProps)}
            </DialogTitle>
          </DialogHeader>
        ) : null}

        {config.content ? (
          <DialogDescription
            className={cn(
              "relative z-10 text-[15px] leading-7 text-[#667085]",
              config.title ? "mt-3" : undefined
            )}
          >
            {renderDialogSlot(config.content, slotProps)}
          </DialogDescription>
        ) : null}

        {customButtons || renderDefaultButtons(buttonConfig, slotProps)}
      </div>
    )
  }

  if (!config) {
    return null
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className={cn(
          "max-w-[372px] rounded-[24px] border border-[#E8EEF8] bg-white p-0 shadow-[0_20px_60px_rgba(15,23,42,0.18)]",
          config.contentClassName
        )}
        onEscapeKeyDown={handleEscapeKeyDown}
        onInteractOutside={handleInteractOutside}
      >
        {renderDialogBody(getSlotProps())}
      </DialogContent>
    </Dialog>
  )
}

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogTrigger,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
}
