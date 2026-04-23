
import { cn } from "@/lib/utils";
import { memo } from "react";
import { GEmpty, type GEmptyProps } from "../ui/empty";

const AIEmptyIcon = ({ size = 120 }: { size?: number }) => (
  <div
    className="relative flex items-center justify-center animate-in zoom-in duration-700"
    style={{ width: size, height: size }}
  >
    <div className="absolute inset-4 rounded-full bg-primary/10 blur-2xl animate-pulse" />

    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className="absolute opacity-20">
      <circle cx="50" cy="50" r="48" stroke="currentColor" strokeWidth="0.5" strokeDasharray="4 4" className="animate-[spin_20s_linear_infinite]" />
      <circle cx="50" cy="50" r="35" stroke="currentColor" strokeWidth="0.5" strokeDasharray="2 6" className="animate-[spin_15s_linear_infinite_reverse]" />
    </svg>

    <div className="relative">
      <div className="w-12 h-12 border border-primary/50 rotate-45 flex items-center justify-center bg-primary/5 backdrop-blur-sm">
        <div className="w-8 h-8 border border-primary/30 flex items-center justify-center animate-[spin_4s_linear_infinite]">
          <div className="w-2 h-2 bg-primary shadow-[0_0_10px_var(--primary)]" />
        </div>
      </div>

      <div className="absolute -top-4 -left-4 w-2 h-2 border-t border-l border-primary animate-pulse" />
      <div className="absolute -top-4 -right-4 w-2 h-2 border-t border-r border-primary animate-pulse [animation-delay:0.5s]" />
      <div className="absolute -bottom-4 -left-4 w-2 h-2 border-b border-l border-primary animate-pulse [animation-delay:1s]" />
      <div className="absolute -bottom-4 -right-4 w-2 h-2 border-b border-r border-primary animate-pulse [animation-delay:1.5s]" />
    </div>
  </div>
);

const EmptyComp = memo(({
  className = '',
  title = '',
  description = '',
  icon,
  loading
}: GEmptyProps & { size?: number; loading?: boolean }) => {

  // 图标封装
  const renderIcon = icon || {
    icon: () => <AIEmptyIcon />
  };

  return (
    <div className={cn(
      loading ? 'opacity-0' : '',
      'w-full h-full box-border py-8 flex flex-col items-center justify-center relative overflow-hidden group',
      "bg-[radial-gradient(circle_at_center,rgba(var(--primary),0.03)_0%,transparent_70%)]",
      className
    )}>
      <GEmpty
        title={title || '暂无数据'}
        description={description || 'NO DATA AVAILABLE'}
        icon={renderIcon}
        className={cn(
          'p-0! gap-0',
          "[&_.ant-empty-header]:mt-6 [&_.ant-empty-header]:text-sm [&_.ant-empty-header]:font-medium [&_.ant-empty-header]:tracking-[0.1em] [&_.ant-empty-header]:text-foreground/70",
          "[&_.ant-empty-description]:mt-2 [&_.ant-empty-description]:text-[10px] [&_.ant-empty-description]:font-mono [&_.ant-empty-description]:opacity-40 [&_.ant-empty-description]:uppercase [&_.ant-empty-description]:tracking-[0.2em]"
        )}
      />

      {/* 底部点缀装饰：1px 扫描线 */}
      <div className="mt-10 h-[1px] w-32 relative overflow-hidden bg-primary/10">
        <div className="absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-primary/50 to-transparent animate-[shimmer_2s_infinite] -translate-x-full"
          style={{ animationName: 'shimmer-effect' }} />
      </div>
    </div>
  );
})

export default EmptyComp

