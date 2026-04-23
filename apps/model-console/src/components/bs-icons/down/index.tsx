import SvgIcon from "@/components/common/svg-icon";
import React, { forwardRef } from "react";

export const DropDownIcon = forwardRef<
    SVGSVGElement & { className: any },
    React.PropsWithChildren<{ className?: string }>
>((props, ref) => {
    return <SvgIcon name="dropdown" ref={ref} {...props} />;
});
