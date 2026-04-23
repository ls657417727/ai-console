import { Tooltip, TooltipContent, TooltipTrigger } from "@gce/ui";
import type { ComponentProps, ReactNode } from "react";

export default function Tip({
  content,
  side,
  asChild = true,
  children,
  styleClasses,
  delayDuration = 200,
}: {
  content: string;
  side: ComponentProps<typeof TooltipContent>["side"];
  asChild?: boolean;
  children: ReactNode;
  styleClasses?: string;
  delayDuration?: number
}): ReactNode {
  return content ? <Tooltip delayDuration={delayDuration}>
    <TooltipTrigger asChild={asChild}>{children}</TooltipTrigger>

    <TooltipContent
      className={`${styleClasses} text-sm shadow-md`}
      side={side}
      avoidCollisions={false}
      sticky="always"
    >
      <div className=" max-w-96 text-left break-all whitespace-normal">{content}</div>
    </TooltipContent>
  </Tooltip> : children
}
