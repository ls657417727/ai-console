import * as React from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import backIconUrl from "@/assets/imgs/agent/create-success-back-icon.png"
import topDecorationUrl from "@/assets/imgs/agent/create-success-top-decoration.png"
import coverImageUrl from "@/assets/imgs/agent/create-success-cover-image.png"
import batteryIconUrl from "@/assets/imgs/agent/create-success-battery-icon.png"
import wifiIconUrl from "@/assets/imgs/agent/create-success-wifi-icon.png"
import cellularIconUrl from "@/assets/imgs/agent/create-success-cellular-icon.png"
import editBadgeUrl from "@/assets/imgs/agent/create-success-edit-badge.png"
import visibilityIconUrl from "@/assets/imgs/agent/create-success-visibility-icon.png"
import switchIconUrl from "@/assets/imgs/agent/create-success-switch-icon.png"
import bottomDividerUrl from "@/assets/imgs/agent/create-success-bottom-divider.png"

export interface CreateSuccussDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onBack?: () => void
  onStartChat?: () => void
  title?: string
  description?: string
  agentName?: string
  visibilityLabel?: string
  startButtonText?: string
  className?: string
}

export function CreateSuccussDialog({
  open,
  onOpenChange,
  onBack,
  onStartChat,
  title = "\u667a\u80fd\u4f53\u521b\u5efa\u6210\u529f",
  description = "\u8d76\u7d27\u8bd5\u8bd5\u5427\u007e",
  agentName = "\u8bba\u6587\u5feb\u901f\u9605\u8bfb\u603b\u7ed3",
  visibilityLabel = "\u516c\u5f00\u00b7\u6240\u6709\u4eba\u53ef\u5bf9\u8bdd",
  startButtonText = "\u5f00\u59cb\u804a\u5929",
  className,
}: CreateSuccussDialogProps) {
  const handleBack = React.useCallback(() => {
    onBack?.()
    onOpenChange(false)
  }, [onBack, onOpenChange])

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-transparent" />
        <DialogPrimitive.Content
          className="fixed inset-0 z-50 border-none bg-transparent p-0 shadow-none focus:outline-none"
          onOpenAutoFocus={(event) => event.preventDefault()}
        >
          <div
            className={cn(
              "relative mx-auto flex h-[100dvh] w-full max-w-[375px] flex-col overflow-hidden bg-[linear-gradient(252.86deg,#F1F7FF_0%,#F5F4FF_64.18%)]",
              className
            )}
          >
            <img
              src={topDecorationUrl}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute right-0 top-[33px] h-[120px] w-[120px] object-cover opacity-20"
            />

            <div className="relative z-[1] flex h-11 w-full items-center">
              <img
                src={batteryIconUrl}
                alt=""
                aria-hidden="true"
                className="absolute right-[14.34px] top-[17.33px] h-[11.33px] w-[24.33px]"
              />
              <img
                src={wifiIconUrl}
                alt=""
                aria-hidden="true"
                className="absolute right-[43.64px] top-[17.33px] h-[7.04px] w-[15.27px]"
              />
              <img
                src={cellularIconUrl}
                alt=""
                aria-hidden="true"
                className="absolute right-[64.24px] top-[17.33px] h-[6.89px] w-[17.1px]"
              />
              <span className="pl-[21px] text-[15px] leading-[18px] tracking-[-0.3px] text-black">
                9:41
              </span>
            </div>

            <div className="relative z-[1] flex h-11 w-full items-center justify-center">
              <button
                type="button"
                onClick={handleBack}
                className="absolute left-0 top-0 flex h-full items-center px-4 text-black active:opacity-70"
                aria-label="\u8fd4\u56de"
              >
                <img src={backIconUrl} alt="" aria-hidden="true" className="h-6 w-6" />
              </button>
              <span className="text-base font-medium leading-[22px] text-black">
                {"\u521b\u5efa\u667a\u80fd\u4f53"}
              </span>
            </div>

            <div className="mt-6 flex flex-1 flex-col rounded-t-[24px] bg-white">
              <div className="mx-auto flex h-full w-[calc(100%-32px)] max-w-[343px] flex-col py-4">
                <div className="flex flex-1 flex-col justify-between">
                  <div className="flex flex-col gap-6">
                    <div className="flex flex-col items-center gap-2 text-center">
                      <DialogPrimitive.Title className="w-full text-[18px] font-semibold leading-[25px] text-[#22262B]">
                        {title}
                      </DialogPrimitive.Title>
                      <DialogPrimitive.Description className="w-full text-sm leading-5 text-[#5F6873]">
                        {description}
                      </DialogPrimitive.Description>
                    </div>

                    <div className="flex flex-col items-center gap-4">
                      <div className="relative flex w-fit flex-col items-end pb-8">
                        <img
                          src={coverImageUrl}
                          alt=""
                          aria-hidden="true"
                          className="h-40 w-40 rounded-[98px] object-cover"
                        />
                        <img
                          src={editBadgeUrl}
                          alt=""
                          aria-hidden="true"
                          className="-mt-8 h-8 w-8"
                        />
                      </div>
                      <p className="w-full text-center text-base font-semibold leading-[22px] text-[#22262B]">
                        {agentName}
                      </p>
                    </div>

                    <div className="h-10 w-full rounded-2xl border border-[#E1E3EF] px-4">
                      <div className="flex h-full items-center justify-between">
                        <div className="flex items-center gap-2">
                          <img
                            src={visibilityIconUrl}
                            alt=""
                            aria-hidden="true"
                            className="h-6 w-6"
                          />
                          <p className="text-base leading-[22px] text-[#333333]">{visibilityLabel}</p>
                        </div>
                        <img src={switchIconUrl} alt="" aria-hidden="true" className="h-5 w-5" />
                      </div>
                    </div>
                  </div>

                  <Button
                    type="button"
                    onClick={onStartChat}
                    className="h-[46px] w-full rounded-[60px] bg-[#165DFF] px-4 py-3 text-base font-semibold text-white shadow-[0px_4px_16px_0px_rgba(19,70,182,0.12)] hover:bg-[#165DFF]/95"
                  >
                    {startButtonText}
                  </Button>
                </div>
              </div>

              <div className="w-full bg-white pb-[max(8px,env(safe-area-inset-bottom))] pt-[18px]">
                <img
                  src={bottomDividerUrl}
                  alt=""
                  aria-hidden="true"
                  className="h-px w-full object-cover"
                />
                <div className="mx-auto h-[4.41px] w-[134.06px] rounded-[45.29px] bg-black" />
              </div>
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

export { CreateSuccussDialog as CreateSuccessDialog }
