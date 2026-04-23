import SvgIcon from "@/components/common/svg-icon";
import React, { forwardRef } from "react";

export const PlusBoxIcon = forwardRef<
    SVGSVGElement & { className: any },
    React.PropsWithChildren<{ className?: string }>
>(({ className, ...props }, ref) => {
    const _className = 'transition text-gray-950 ' + (className || '')
    return <SvgIcon name="plusbox" ref={ref} {...props} className={_className} />;
});

export const PlusBoxIconDark = forwardRef<
    SVGSVGElement & { className: any },
    React.PropsWithChildren<{ className?: string }>
>(({ className, ...props }, ref) => {
    const _className = 'transition text-gray-950 ' + (className || '')
    return <SvgIcon name="plusbox-dark" ref={ref} {...props} className={_className} />;
});
