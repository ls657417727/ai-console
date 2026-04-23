import SvgIcon from "@/components/common/svg-icon";
import React, { forwardRef } from "react";

export const KnowledgeIcon = forwardRef<
    SVGSVGElement & { className: any },
    React.PropsWithChildren<{ className?: string }>
>(({ className, ...props }, ref) => {
    return <SvgIcon name="knowledge" ref={ref} {...props} className={className || ''} />;
});

export const BookIcon = forwardRef<
    SVGSVGElement & { className: any },
    React.PropsWithChildren<{ className?: string }>
>(({ className, ...props }, ref) => {
    return <SvgIcon name="file-logo" ref={ref} {...props} className={className || ''} />;
});

export const QaIcon = forwardRef<
    SVGSVGElement & { className: any },
    React.PropsWithChildren<{ className?: string }>
>(({ className, ...props }, ref) => {
    return <SvgIcon name="qa-logo" ref={ref} {...props} className={className || ''} />;
});
