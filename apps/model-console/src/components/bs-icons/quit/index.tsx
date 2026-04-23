import SvgIcon from "@/components/common/svg-icon";
import React, { forwardRef } from "react";

export const QuitIcon = forwardRef<
    SVGSVGElement & { className: any },
    React.PropsWithChildren<{ className?: string }>
>(({ className, ...props }, ref) => {
    return <SvgIcon name="quit" ref={ref} {...props} className={className || ''} />;
});
