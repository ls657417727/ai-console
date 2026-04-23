import SvgIcon from "@/components/common/svg-icon";
import React, { forwardRef } from "react";

export const DelIcon = forwardRef<
  SVGSVGElement & { className: any },
  React.PropsWithChildren<{ className?: string }>
>((props, ref) => {
  return <SvgIcon ref={ref} name="del" {...props} ></SvgIcon>
});


export const TrashIcon = forwardRef<
  SVGSVGElement & { className: any },
  React.PropsWithChildren<{ className?: string }>
>((props, ref) => {
  return <SvgIcon ref={ref} name="trash" {...props} ></SvgIcon>
});
