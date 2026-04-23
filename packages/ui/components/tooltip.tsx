"use client"
import * as React from "react"
import * as TooltipPrimitive from "@radix-ui/react-tooltip"

import { cn } from "@/lib/utils"
import { CircleHelp } from "lucide-react"

type TooltipContentProps = React.ComponentProps<typeof TooltipPrimitive.Content> & {
  arrowClassName?: string
}

function getTooltipArrowBackgroundClasses(className?: string) {
  if (typeof className !== "string") {
    return []
  }

  return className
    .trim()
    .split(/\s+/)
    .filter((token) => /(^|:)!?bg-/.test(token))
}

function TooltipProvider({
  delayDuration = 0,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
  return (
    <TooltipPrimitive.Provider
      data-slot="tooltip-provider"
      delayDuration={delayDuration}
      {...props}
    />
  )
}

function Tooltip({
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Root>) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />
}

function TooltipTrigger({
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Trigger>) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />
}

function TooltipContent({
  className,
  arrowClassName,
  sideOffset = 0,
  children,
  ...props
}: TooltipContentProps) {
  const arrowBackgroundClasses = getTooltipArrowBackgroundClasses(className)

  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        data-slot="tooltip-content"
        sideOffset={sideOffset}
        className={cn(
          "data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0 data-[state=delayed-open]:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs has-data-[slot=kbd]:pr-1.5 **:data-[slot=kbd]:relative **:data-[slot=kbd]:isolate **:data-[slot=kbd]:z-50 **:data-[slot=kbd]:rounded-xl z-50 w-fit max-w-xs origin-(--radix-tooltip-content-transform-origin) bg-foreground text-background",
          className
        )}
        {...props}
      >
        {children}
        <TooltipPrimitive.Arrow
          className={cn(
            "size-2.5 rotate-45 rounded-[2px] z-50 translate-y-[calc(-50%_-_2px)] bg-foreground fill-transparent",
            arrowBackgroundClasses,
            arrowClassName
          )}
        />
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  )
}

type QuestionTooltipProps = {
  error?: boolean;
  className?: string;
  content?: React.ReactNode;
  children?: React.ReactNode;
};

export const QuestionTooltip = ({
  error = false,
  className,
  content = null,
  // 新增：支持自定义触发元素，默认保留问号图标
  children = null,
}: QuestionTooltipProps) => (
  <TooltipProvider delayDuration={100}>
    <Tooltip defaultOpen={false}>
      <TooltipTrigger asChild>
        <span className={cn("inline-flex", className)} tabIndex={-1}>
          {/* 保留原有问号图标作为默认值，同时支持传入自定义内容 */}
          {children || (
            <CircleHelp className={cn("w-3.5 h-3.5", error && "text-red-500")} />
          )}
        </span>
      </TooltipTrigger>
      <TooltipContent className={cn(error && "bg-red-500/80")}>
        <div className="max-w-96 text-left break-all whitespace-normal">{content}</div>
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
);

export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger }
