import { cn } from "@gce/ui";
import { TooltipContent, TooltipTrigger,Tooltip } from "@gce/ui";
type Props = {
  children: React.ReactNode;
  content?: React.ReactNode | string;
}
/**全局，提示组件 */
export default function TooltipComp({ children="", content="" }: Props) {
  return <>
    <Tooltip>
      <TooltipTrigger asChild>
        {children}
      </TooltipTrigger>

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

    </Tooltip>
  </>
}
