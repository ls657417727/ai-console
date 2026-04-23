import SvgIcon from "@/components/common/svg-icon";
import React, { forwardRef } from "react";

export const ApplicationIcon = forwardRef<
    SVGSVGElement & { className: any },
    React.PropsWithChildren<{ className?: string }>
>(({ className, ...props }, ref) => {
    return <SvgIcon name="application" ref={ref} {...props} className={className || ''} />;
});
