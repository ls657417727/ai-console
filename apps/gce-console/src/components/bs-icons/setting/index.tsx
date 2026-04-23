import SvgIcon from "@/components/common/svg-icon";
import React, { forwardRef } from "react";
import { cn } from "@/lib/utils";

type SettingIconProps = Omit<React.ComponentPropsWithoutRef<typeof SvgIcon>, "name">;

export const SettingIcon = forwardRef<SVGSVGElement, SettingIconProps>(
  ({ className, ...props }, ref) => {
    return (
      <SvgIcon
        name="setting"
        ref={ref}
        className={cn("text-[#9CA3BA]", className)}
        {...props}
      />
    );
  }
);
