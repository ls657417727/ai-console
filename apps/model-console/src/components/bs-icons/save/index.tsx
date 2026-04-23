import SvgIcon from "@/components/common/svg-icon";
import React, { forwardRef } from "react";

export const SaveIcon = forwardRef<
    SVGSVGElement & { className: any },
    React.PropsWithChildren<{ className?: string }>
>(({ className, ...props }, ref) => {
    const _className = 'transition text-gray-0 ' + (className || '')
    return <SvgIcon name="icon" ref={ref} {...props} className={_className} />;
});
