import { Globe2, Lock } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { cn } from "@/lib/utils"

type PublishDrawerProps = {
  open: boolean
  privacy: 1 | 2
  submitting?: boolean
  onOpenChange: (open: boolean) => void
  onPrivacyChange: (privacy: 1 | 2) => void
  onConfirm: () => void
}

const privacyOptions = [
  {
    value: 1 as const,
    title: "公开",
    description: "（所有人可见，需审核）",
    icon: Globe2,
  },
  {
    value: 2 as const,
    title: "私密",
    description: "（仅自己可见）",
    icon: Lock,
  },
]

export default function PublishDrawer({
  open,
  privacy,
  submitting = false,
  onOpenChange,
  onPrivacyChange,
  onConfirm,
}: PublishDrawerProps) {
  return (
    <Drawer
      open={open}
      onOpenChange={(nextOpen) => {
        if (submitting && !nextOpen) {
          return
        }
        onOpenChange(nextOpen)
      }}
    >
      <DrawerContent
        className="rounded-t-3xl px-4 pb-6"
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
        <DrawerHeader className="px-0 text-left">
          <DrawerTitle className="text-base text-center font-semibold text-[#22262B]">
            可见范围
          </DrawerTitle>
        </DrawerHeader>

        <div className="space-y-3">
          {privacyOptions.map((item) => {
            const active = privacy === item.value
            const Icon = item.icon

            return (
              <button
                key={item.value}
                type="button"
                className={cn(
                  "flex w-full items-center gap-2 rounded-md border px-4 py-4 text-left transition-all",
                  active
                    ? "border-primary bg-[#EEF4FF]"
                    : "border-b1 bg-background"
                )}
                disabled={submitting}
                onClick={() => onPrivacyChange(item.value)}
              >
                <div
                  className={cn(
                    "flex size-10 transition-all shrink-0 items-center justify-center rounded-full",
                    active ? "bg-primary text-[#fff]" : "bg-layout text-text-regular"
                  )}
                >
                  <Icon className="size-4" />
                </div>
                <div className="flex-1 flex items-center text-sm overflow-hidden">
                  <div className="font-[500]">{item.title}</div>
                  <div className="text-text-regular">
                    {item.description}
                  </div>
                </div>
              </button>
            )
          })}
        </div>

        <Button
          type="button"
          className="mt-6 h-12 w-full rounded-[60px] text-base font-semibold"
          disabled={submitting}
          onClick={onConfirm}
        >
          {submitting ? "发布中..." : "确认发布"}
        </Button>
      </DrawerContent>
    </Drawer>
  )
}
