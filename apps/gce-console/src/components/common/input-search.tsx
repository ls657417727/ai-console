import { cn } from "@/lib/utils"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@gce/ui"
import * as React from "react";
import { SearchIcon } from "lucide-react";
export type InputProps = React.ComponentPropsWithoutRef<typeof InputGroupInput>
const SearchInput = React.forwardRef<HTMLInputElement, InputProps & { inputClassName?: string, isGadien?: boolean, searchIcon?: React.ReactNode }>(
  ({ className, inputClassName, close = true, searchIcon, ...props }, ref) => {
    return <InputGroup className={cn(className, 'bg-background dark:bg-input')}>
      <InputGroupInput id="inline-start-input" placeholder="Search..." type="text" ref={ref} close={close} className={cn(inputClassName)} {...props} />
      <InputGroupAddon align="inline-start">
        {searchIcon ?? <SearchIcon className="text-muted-foreground" />}
      </InputGroupAddon>
    </InputGroup>
  }
)

SearchInput.displayName = "SearchInput"

export { SearchInput }
