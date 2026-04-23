import React, { forwardRef } from "react";
import SvgIcon from "@/components/common/svg-icon";
import { cn } from "@/lib/utils";

export const LoadIcon = forwardRef<
  SVGSVGElement & { className: any },
  React.PropsWithChildren<{ className?: string }>
>(({ className, ...props }, ref) => {
  return <SvgIcon ref={ref} name="load" {...props} className={cn('text-gray-50 animate-spin', className)}></SvgIcon>
});


export const LoadingIcon = forwardRef<
  SVGSVGElement & { className: any },
  React.PropsWithChildren<{ className?: string }>
>(({ className, ...props }, ref) => {
  return <SvgIcon ref={ref} name="loading" {...props} className={cn('text-gray-50', className)}></SvgIcon>
});
