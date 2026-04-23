import SvgIcon from "@/components/common/svg-icon";
import React, { forwardRef } from "react";

export const AvatarIcon = forwardRef<
  SVGSVGElement & { className: any },
  React.PropsWithChildren<{ className?: string }>
>((props, ref) => {
  return <SvgIcon name="avatar" ref={ref} {...props} />;
});
