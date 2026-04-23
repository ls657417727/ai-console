import SvgIcon from "@/components/common/svg-icon";
import React, { forwardRef } from "react";

export const FlagIcon = forwardRef<
    SVGSVGElement & { className: any },
    React.PropsWithChildren<{ className?: string }>
>((props, ref) => {
    return <SvgIcon name="flag" ref={ref} {...props} />;
});
