import SvgIcon from "@/components/common/svg-icon";
import React, { forwardRef } from "react";

type Type = "info" | "error" | "success" | "warning";

const iconNames: Record<Type, string> = {
  info: "info1",
  error: "error1",
  success: "success1",
  warning: "warning1",
};

export const ToastIcon = forwardRef<
  SVGSVGElement & { type: Type },
  React.PropsWithChildren<{ type?: Type }>
>(({ type = "info", ...props }, ref) => {
  const name = iconNames[type];
  return <SvgIcon ref={ref} name={name} {...props} />;
});
