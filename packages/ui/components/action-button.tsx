import type { ComponentProps, ComponentPropsWithoutRef, ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "./button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "..";

type ActionButtonProps = Omit<ComponentProps<typeof Button>, "children"> & {
  children: ReactNode;
  dropDown?: ReactNode;
  align?: ComponentPropsWithoutRef<typeof PopoverContent>["align"];
  buttonTipContent?: ReactNode;
  delayDuration?: number;
  iconClassName?: string;
};

export function ActionButton({
  children,
  className = '',
  dropDown = null,
  align = 'center',
  buttonTipContent = null,
  delayDuration = 700,
  variant = "default",
  iconClassName = '',
  ...props
}: ActionButtonProps) {

  return <div className="flex items-center">
    <>
      {buttonTipContent ? <TooltipProvider>
        <Tooltip delayDuration={delayDuration}>
          <TooltipTrigger asChild>
            <Button variant={variant} className={`rounded-r-none ${className}`} {...props}>{children}</Button>
          </TooltipTrigger>
          <TooltipContent className="bg-[#fff] text-gray-800">
            {buttonTipContent}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider> :
        <Button variant={variant} className={`rounded-r-none ${className}`} {...props}>{children}</Button>
      }
    </>
    <Popover>
      <PopoverTrigger asChild>
        <Button
          size={props.size || 'icon'}
          variant={variant}
          className={`rounded-l-none ml-[1px] [&[data-state=open]>svg]:rotate-180 ${iconClassName}`}
        ><ChevronDown className="size-4" /></Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align={align}>
        {dropDown}
      </PopoverContent>
    </Popover>
  </div>
};
