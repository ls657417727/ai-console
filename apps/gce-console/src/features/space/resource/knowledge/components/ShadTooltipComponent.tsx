import { Tooltip, TooltipContent, TooltipTrigger } from "@gce/ui";
import type { ComponentProps, ReactNode } from "react";

export default function ShadTooltip({
  content,
  side,
  asChild = true,
  children,
  styleClasses,
  delayDuration = 500,
}: {
  content: ReactNode;
  side?: ComponentProps<typeof TooltipContent>["side"];
  asChild?: boolean;
  children: ReactNode;
  styleClasses?: string;
  delayDuration?: number;
}): ReactNode {
  return (
    <Tooltip delayDuration={delayDuration}>
      <TooltipTrigger asChild={asChild}>{children}</TooltipTrigger>

      <TooltipContent
        className={styleClasses}
        side={side}
        avoidCollisions={false}
        sticky="always"
      >
        {content}
      </TooltipContent>
    </Tooltip>
  );
}
