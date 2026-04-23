import * as React from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"

import { Button } from "@/components/ui/button"
import createDialogHero from "@/assets/imgs/agent/agent-create-dialog-hero.png"
import Loading from "@/components/common/loading"
import { isAppleMobileDevice } from "@/lib/utils"
const DEFAULT_PLACEHOLDER =
  "例如：你是一位资深教授，写过30篇以上论文，对论文的要求和专业领域现状都很了解。擅长快速总结评审论文，输出以下内容：1、论文思维导图；2、关键事件的时间线；3、精彩片段；4、论点辩证；"

export interface CreateDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit?: (prompt: string) => void | Promise<void>
  placeholder?: string
  defaultPrompt?: string
  submitting?: boolean
}

export function CreateDialog({
  open,
  onOpenChange,
  onSubmit,
  placeholder = DEFAULT_PLACEHOLDER,
  defaultPrompt = "",
  submitting = false,
}: CreateDialogProps) {
  const [prompt, setPrompt] = React.useState(defaultPrompt)
  const [error, setError] = React.useState<boolean>(false)
  React.useEffect(() => {
    if (open) {
      setPrompt(defaultPrompt)
    }
  }, [defaultPrompt, open])

  const handleSubmit = React.useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      setError(false);
      event.preventDefault()
      if (!prompt.trim()) {
        setError(true)
        return
      }
      if (!onSubmit || submitting) {

        return
      }

      await onSubmit(prompt.trim())
    },
    [onSubmit, prompt, submitting]
  )
  const appleInputStyle = isAppleMobileDevice() ? { fontSize: 16 } : undefined
  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(nextOpen) => {
        // 提交中禁止关闭弹窗，避免创建流程被打断
        if (submitting && !nextOpen) {
          return
        }
        onOpenChange(nextOpen)
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=closed]:animate-out data-[state=open]:animate-in data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          className="fixed left-1/2 top-1/2 z-50 flex max-h-[600px] w-[calc(100vw-32px)] max-w-[343px] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-2xl bg-white p-4 shadow-lg focus:outline-none"
          onOpenAutoFocus={(event) => event.preventDefault()}
          onEscapeKeyDown={(event) => {
            if (submitting) {
              event.preventDefault()
            }
          }}
          onInteractOutside={(event) => {
            if (submitting) {
              event.preventDefault()
            }
          }}
        >
          <div className="flex w-full flex-col items-center gap-2">
            <img
              src={createDialogHero}
              alt=""
              className="h-[135px] w-[199px] object-cover"
            />
            <div className="flex w-full flex-col items-center gap-2 text-center">
              <DialogPrimitive.Title className="w-full text-[18px] font-semibold leading-[25px] text-[#22262B]">
                创建智能体
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="w-full text-sm leading-5 text-[#5F6873]">
                简述智能体角色、目标任务和细节要求
              </DialogPrimitive.Description>
            </div>
          </div>

          <form className="flex w-full flex-1 flex-col gap-4" onSubmit={handleSubmit}>
            <div className=" rounded border-[0.5px] border-[#C0C7D1] bg-white p-3">
              <textarea
                style={appleInputStyle}
                disabled={submitting}
                value={prompt}
                onChange={(event) => {
                  setPrompt(event.target.value);
                  if ((event.target.value || '').trim()) {
                    setError(false);
                  }
                }}
                placeholder={placeholder}
                className="h-[207px] w-full resize-none border-none bg-transparent p-0 text-sm leading-[1.45] text-[#5F6873] placeholder:text-[#5F6873] focus:outline-none"
                aria-label="创建智能体提示词输入框"
              />
              {error &&
                <p className="text-text-regular text-sm">请输入描述</p>
              }

            </div>

            <Button
              type="submit"
              disabled={submitting || !prompt}
              variant={'default'}
              className="w-full h-[46px] text-base rounded-[60px] relative"
            >
              <Loading loading={submitting} />
              {submitting ? '创建中...' : '创建'}
            </Button>
          </form>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
