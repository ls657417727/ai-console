import { type ReactNode } from 'react';

interface SectionTitleProps {
  /** 标题文字，也可以通过 children 传递 */
  title?: string;
  /** 对应 Vue 的默认插槽 */
  children?: ReactNode;
  /** 对应 Vue 的 opetate 具名插槽 */
  operate?: ReactNode;
  /** 额外的类名 */
  className?: string;
}

export default function SectionTitle({
  title,
  children,
  operate,
  className = ""
}: SectionTitleProps) {
  return (
    <h2
      className={`mb-4 flex items-center text-base font-medium text-text-primary ${className}`}
    >
      <div className="mr-2 h-4 w-[3px] shrink-0 bg-primary" />

      {/* 内容区域 */}
      <div className="flex flex-1 items-center justify-between pb-[2px]">
        {/* 标题内容：优先渲染 children，兜底渲染 title */}
        <div className="flex items-center">
          {children || title}
        </div>

        {/* 右侧操作区 */}
        {operate && (
          <div className="flex items-center">
            {operate}
          </div>
        )}
      </div>
    </h2>
  );
};
