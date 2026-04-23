import { cn } from "@/lib/utils"
import { Input } from "@gce/ui"
import SvgIcon from "./svg-icon"
import * as React from "react";
export type InputProps = React.InputHTMLAttributes<HTMLInputElement>
const SearchInput = React.forwardRef<HTMLInputElement, InputProps & { inputClassName?: string, isGadien?: boolean, iconClassName?: string }>(
  ({ className, inputClassName, iconClassName, ...props }, ref) => {
    return <div className={cn("relative  flex items-center", className)}>
      <SvgIcon name='search' className={cn("h-5 w-5 absolute left-2 top-2 z-10", iconClassName)} />
      <Input type="text" ref={ref} className={cn("pl-8", inputClassName)} {...props}></Input>
    </div>
  }
)

SearchInput.displayName = "SearchInput"

export { SearchInput }
