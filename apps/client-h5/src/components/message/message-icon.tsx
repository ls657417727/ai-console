import type React from "react";
import { cn } from "@/lib/utils";
import SvgIcon from "../common/svg-icon";

type BtnType = "copy" | "like" | "unLike" | "create" | "share";

interface MessageIconProps {
  className?: string;
  type: BtnType;
  onClick?: React.MouseEventHandler<SVGSVGElement>;
}

const iconMap = {
  copy: "copy",
  create: "rebuild",
  like: "like",
  unLike: "unlike",
  share: "share",
} satisfies Record<BtnType, string>;

export default function MessageIcon({
  className = "",
  type,
  onClick,
}: MessageIconProps) {
  const Icon = iconMap[type];
  const titleMap = {
    copy: "复制",
    create: "重新生成",
    like: "点赞",
    unLike: "点踩",
    share: "分享",
  } satisfies Record<BtnType, string>;

  return (
    <span title={titleMap[type]}>
      <SvgIcon
        name={Icon}
        className={cn(
          "size-5 cursor-pointer text-gray-400 transition hover:text-gray-600",
          className
        )}
        onClick={(event) => {
          event.stopPropagation();
          onClick?.(event);
        }}
      />
    </span>
  );
}
