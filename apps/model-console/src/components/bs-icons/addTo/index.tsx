import SvgIcon from "@/components/common/svg-icon";
import React, { forwardRef } from "react";

export const AddToIcon = forwardRef<
  SVGSVGElement & { className: any },
  React.PropsWithChildren<{ className?: string }>
>(({ className, ...props }, ref) => {
  const _className = 'transition text-gray-400 ' + (className || '')
  return <SvgIcon name="addTo" ref={ref} {...props} className={_className} />;
});
