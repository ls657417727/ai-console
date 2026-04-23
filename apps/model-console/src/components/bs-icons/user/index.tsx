import SvgIcon from "@/components/common/svg-icon";
import React, { forwardRef } from "react";

export const UserIcon = forwardRef<
    SVGSVGElement & { className: any },
    React.PropsWithChildren<{ className?: string }>
>((props, ref) => {
    return <SvgIcon name="user2" ref={ref} {...props} />;
});
