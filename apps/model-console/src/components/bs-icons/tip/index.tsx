import SvgIcon from "@/components/common/svg-icon";
import React, { forwardRef } from "react";

export const TipIcon = forwardRef<
    SVGSVGElement & { className: any },
    React.PropsWithChildren<{ className?: string }>
>((props, ref) => {
    return <SvgIcon name="icon2" ref={ref} {...props} />;
});
