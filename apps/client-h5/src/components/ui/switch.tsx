"use client";

import * as React from "react";
import * as SwitchPrimitives from "@radix-ui/react-switch";

import { cn } from "@/lib/utils";

type SwitchProps = React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root> & {
  texts?: readonly string[];
};

const Switch = React.forwardRef<
  React.ComponentRef<typeof SwitchPrimitives.Root>,
  SwitchProps
>(({ className, texts, "aria-label": ariaLabel, ...props }, ref) => {
  const resolvedAriaLabel =
    ariaLabel ?? (texts?.length ? texts.filter(Boolean).join("/") : undefined);

  return (
    <SwitchPrimitives.Root
      aria-label={resolvedAriaLabel}
      className={cn(
        // data-[state=checked]:bg-[linear-gradient(90deg,#38F_0%,#B168FF_100%)]
        "peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full  shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary bg-bo-repeate data-[state=unchecked]:bg-[#C0C7D1]",
        className,
      )}
      {...props}
      ref={ref}
    >
      <SwitchPrimitives.Thumb
        className={cn(
          "pointer-events-none block h-4 w-4 rounded-full bg-background shadow-lg ring-0 transition-transform data-[state=checked]:translate-x-4 data-[state=unchecked]:translate-x-1",
        )}
      />
    </SwitchPrimitives.Root>
  );
});
Switch.displayName = SwitchPrimitives.Root.displayName;

export { Switch };
