import * as React from "react"

import { cn, isAppleMobileDevice } from "@/lib/utils"

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentProps<"textarea">
>(({ className, style, ...props }, ref) => {
  const appleInputStyle = isAppleMobileDevice() ? { fontSize: 16 } : undefined

  return (
    <textarea
      className={cn(
        "flex min-h-[60px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        className
      )}
      ref={ref}
      style={{ ...appleInputStyle, ...style }}
      {...props}
    />
  )
})
Textarea.displayName = "Textarea"

export { Textarea }
