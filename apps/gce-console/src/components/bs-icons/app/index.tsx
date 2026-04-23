import SvgIcon from "@/components/common/svg-icon";
import React, { forwardRef } from "react";

export const HelperIcon = forwardRef<
  SVGSVGElement & { className: any },
  React.PropsWithChildren<{ className?: string }>
>((props, ref) => {
  return <SvgIcon name="helper" ref={ref} {...props} />;
});

export const FlowIcon = forwardRef<
  SVGSVGElement & { className: any },
  React.PropsWithChildren<{ className?: string }>
>((props, ref) => {
  return <SvgIcon name="flow3" ref={ref} {...props} />;
});

export const AbilitiesIcon = forwardRef<
  SVGSVGElement & { className: any },
  React.PropsWithChildren<{ className?: string }>
>((props, ref) => {
  return <SvgIcon name="abilities" ref={ref} {...props} />;
});
