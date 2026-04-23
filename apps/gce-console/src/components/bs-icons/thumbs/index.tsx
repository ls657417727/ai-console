import SvgIcon from "@/components/common/svg-icon";
import React, { forwardRef } from "react";
import { cn } from "@/lib/utils";

type ThunmbIconType = "copy" | "like" | "unLike" | "copyDark" | "likeDark" | "unLikeDark";

const iconNames: Record<ThunmbIconType, string> = {
  copy: "copy",
  like: "like",
  unLike: "unlike",
  copyDark: "copy",
  likeDark: "like",
  unLikeDark: "unlike",
};

export const ThunmbIcon = forwardRef<
  SVGSVGElement & { type: ThunmbIconType; className: string },
  React.PropsWithChildren<{ type: ThunmbIconType; className: string }>
>(({ type, className, ...props }, ref) => {
  const name = iconNames[type];
  const _className = cn("transition text-gray-400 hover:text-gray-500", className);
  return <SvgIcon ref={ref} name={name} {...props} className={_className} />;
});
