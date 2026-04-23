import * as React from "react"

import { cn, isAppleMobileDevice } from "@/lib/utils"

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, style, type, ...props }, ref) => {
    const appleInputStyle = isAppleMobileDevice() ? { fontSize: 16 } : undefined

    return (
      <input
        type={type}
        className={cn(
          "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          className
        )}
        ref={ref}
        style={{ ...appleInputStyle, ...style }}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

export { Input }
