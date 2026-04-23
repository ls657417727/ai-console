import { Tooltip, TooltipContent, TooltipTrigger } from "@gce/ui";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils"; // 假设你有 shadcn 默认的 cn 工具函数

interface LineClampTooltipProps {
  children: ReactNode;
  lines?: number;
  className?: string;
  content?: ReactNode;
}

export default function LineClampTooltip({
  children,
  lines = 1,
  className = "",
  content,
}: LineClampTooltipProps) {
  const textRef = useRef<HTMLDivElement>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);

  const checkOverflow = () => {
    const el = textRef.current;
    if (el) {
      // 通过 clientHeight 判断是否触发了 line-clamp 限制
      setIsOverflowing(el.scrollHeight > el.clientHeight || el.scrollWidth > el.clientWidth);
    }
  };

  useEffect(() => {
    checkOverflow();
    window.addEventListener("resize", checkOverflow);
    return () => window.removeEventListener("resize", checkOverflow);
  }, [children, lines]);

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div
          ref={textRef}
          className={cn("overflow-hidden break-all", className)}
          style={{
            display: "-webkit-box",
            WebkitBoxOrient: "vertical",
            WebkitLineClamp: lines,
          }}
        >
          {children}
        </div>
      </TooltipTrigger>

      {isOverflowing && (
        <TooltipContent
          className={cn(
            "bg-white dark:bg-background dark:border-none text-text-primary border border-gray-200 shadow-md",
            "max-w-[300px]" // 限制最大宽度
          )}
        >
          <div
            className={cn(
              "max-h-[300px] overflow-auto",
              // 隐藏滚动条的样式
              "scrollbar-none", // 如果你安装了 tailwind-scrollbar-hide 插件可以使用这个
              "[&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]" // 原生 CSS 隐藏写法
            )}
          >
            {content || children}
          </div>
        </TooltipContent>
      )}
    </Tooltip>
  );
}
