import SvgIcon from "@/components/common/svg-icon";
import React, { forwardRef } from "react";

export const PromptIcon = forwardRef<
    SVGSVGElement & { className: any },
    React.PropsWithChildren<{ className?: string }>
>(({ className, ...props }, ref) => {
    const _className = 'transition text-gray-950 ' + (className || '')
    return <SvgIcon name="prompt" ref={ref} {...props} className={_className} />;
});
