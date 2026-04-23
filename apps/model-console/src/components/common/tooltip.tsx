import { TooltipContent, TooltipTrigger, Tooltip, cn } from "@gce/ui";
type Props = {
  children: React.ReactNode;
  content?: React.ReactNode | string;
  side?: 'left' | 'top' | 'bottom' | 'right'
}
/**全局，提示组件 */
export default function TooltipComp({ children = "", content = "", side = 'top' }: Props) {
  return <>
    <Tooltip>
      <TooltipTrigger asChild>
        {children}
      </TooltipTrigger>

      <TooltipContent
        side={side}
        className={cn(
          "bg-white dark:bg-background dark:border-none text-text-primary shadow",
          "max-w-[300px]" // 限制最大宽度
        )}
      >
        <div
          className={cn(
            "max-h-[300px] overflow-y-auto overflow-x-hidden break-all whitespace-pre-wrap",
            // 隐藏滚动条的样式
            "scrollbar-none", // 如果你安装了 tailwind-scrollbar-hide 插件可以使用这个
            "[&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]" // 原生 CSS 隐藏写法
          )}
        >
          {content || children}
        </div>
      </TooltipContent>

    </Tooltip>
  </>
}
