import SvgIcon from "@/components/common/svg-icon";
import React, { forwardRef } from "react";

export const LabelIcon = forwardRef<
    SVGSVGElement & { className: any },
    React.PropsWithChildren<{ className?: string }>
>(({ className, ...props }, ref) => {
    return <SvgIcon name="label1" ref={ref} {...props} className={className || ''} />;
});
