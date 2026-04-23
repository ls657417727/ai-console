import { useTranslation } from "react-i18next"
import { Dialog, DialogHeader, DialogTitle, DialogContent, DialogFooter, DialogClose } from "@gce/ui/components/dialog"
import { Button } from "@gce/ui/components/button"
import React, { type ReactNode, type ComponentType } from "react"
import { cn } from "@/lib/utils"
import { X } from "lucide-react"

interface DialogProps {
  /**dialogContent类名样式 */
  className?: string
  boxClassName?: string
  open: boolean
  title: string
  /**确认按钮价值loading */
  loading?: boolean
  /**是否显示footer 默认true */
  footer?: boolean
  children: ReactNode | ComponentType
  setOpen: (open: boolean) => void
  /**自定义footer render */
  customFooterRender?: () => ReactNode
  onSubmit?: () => void
  onDelete?: () => void
}

export default function DialogComp({
  title,
  open,
  footer = true,
  setOpen,
  children,
  onSubmit,
  onDelete,
  customFooterRender,
  loading = false,
  className = '',
  boxClassName = ''
}: DialogProps) {
  const { t } = useTranslation()
  const renderChildren =
    React.isValidElement(children) || typeof children !== "function" ? children : React.createElement(children)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className={`sm:rounded-[12px] p-0 max-h-[90vh] min-[1920px]:max-h-[80vh] min-[2420px]:max-h-[60vh] shadow-lg w-[auto]  min-w-[300px] max-w-5xl flex flex-col z-50 gap-0 ${className}`}>
        <DialogHeader className="sm:rounded-t-[12px] flex-shrink-0 px-4 py-5 border-b-[1px] bg-[linear-gradient(180deg,#EBF0FF_0%,#FFF_100%)] dark:bg-[linear-gradient(180deg,var(--layout),var(--background))]">
          <DialogTitle className="text-[16px] font-[500] pr-[24px] truncate">{title}</DialogTitle>
        </DialogHeader>
        {/* 👇 关键：在 Input 前放一个不可见、可聚焦但不干扰 UI 的元素 */}
        <span tabIndex={0} className="absolute -top-px left-0 w-0 h-0 overflow-hidden" />
        <div className={cn("flex-1 relative overflow-auto p-6", boxClassName)}>
          {renderChildren}
          {/* <div className={`px-0 py-3 whitespace-normal break-words  ${boxClassName}`}>{renderChildren}</div> */}
        </div>
        {footer && <DialogFooter className="px-6 py-4 border-t-[1px]">
          {customFooterRender ? customFooterRender?.() :
            <div className="flex-shrink-0 mt-2 flex justify-end gap-2">
              <Button variant="outline" className="" onClick={() => setOpen(false)}>
                {t('common.cancel')}
              </Button>

              {onSubmit && (
                <Button
                  variant="default"
                  className=""
                  type="button"
                  onClick={(e) => {
                    // 防止弹窗关闭瞬间点击穿透触发底部按钮
                    e.stopPropagation();
                    onSubmit();
                  }}
                  disabled={loading}
                >
                  {loading && <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></span>}
                  {t('common.confirm')}
                </Button>
              )}
            </div>}

        </DialogFooter>}

      </DialogContent>
    </Dialog>
  )
}
