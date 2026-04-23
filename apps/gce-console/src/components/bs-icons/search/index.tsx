import SvgIcon from "@/components/common/svg-icon";
import React, { forwardRef } from "react";

export const SearchIcon = forwardRef<
    SVGSVGElement & { className: any },
    React.PropsWithChildren<{ className?: string }>
>((props, ref) => {
    return <SvgIcon name="search1" ref={ref} {...props} />;
});
