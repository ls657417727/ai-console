import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarFooter,
  SidebarRail,
} from '@gce/ui'
import { Skeleton } from '@gce/ui'

export function AppSidebarSkeleton() {
  return (
    <Sidebar collapsible="icon">
      {/* 1. Logo / Header 骨架 */}
      <SidebarHeader>
        <div className="flex items-center gap-2 px-2 py-2">
          {/* 模拟 Logo 图标 */}
          <Skeleton className="h-8 w-8 shrink-0 rounded-lg" />
          {/* 模拟 Team 名称和副标题 */}
          <div className="flex flex-col gap-1 overflow-hidden">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3 w-16" />
          </div>
        </div>
      </SidebarHeader>

      {/* 2. 菜单内容骨架 */}
      <SidebarContent className="px-2">
        {/* 模拟几个菜单组 */}
        {Array.from({ length: 3 }).map((_, groupIndex) => (
          <div key={groupIndex} className="mt-4 flex flex-col gap-2">
            {/* 组标题 (Label) */}
            <div className="px-2">
              <Skeleton className="h-3 w-12" />
            </div>

            {/* 组内菜单项 */}
            {Array.from({ length: 4 }).map((_, itemIndex) => (
              <div key={itemIndex} className="flex h-8 items-center gap-2 px-2">
                {/* 图标 */}
                <Skeleton className="h-4 w-4 shrink-0" />
                {/* 菜单文字 */}
                <Skeleton className="h-4 w-full max-w-[140px]" />
                {/* 偶尔出现的右侧箭头或徽标 */}
                {itemIndex % 3 === 0 && (
                  <Skeleton className="ml-auto h-3 w-3 rounded-full" />
                )}
              </div>
            ))}
          </div>
        ))}
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  )
}
