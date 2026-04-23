import SvgIcon from "@/components/common/svg-icon";
import React, { forwardRef } from "react";

export const EnIcon = forwardRef<
    SVGSVGElement & { className: any },
    React.PropsWithChildren<{ className?: string }>
>(({ className, ...props }, ref) => {
    return <SvgIcon name="en" ref={ref} {...props} className={className || ''} />;
});
