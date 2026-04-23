import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

// 定义字段映射的接口
export interface FieldNames {
  label?: string;
  value?: string;
}

type ValueType = string | number | undefined;

interface FilterTagGroupProps<T> {
  /** 标签数据源 */
  options: T[];
  /** 当前选中的值 */
  value?: ValueType;
  /** 切换回调 */
  onChange?: (val?: ValueType) => void;
  /** 左侧标题 */
  label?: string;
  /** 自定义字段名映射 */
  fieldNames?: FieldNames;
  /** 是否显示“全部”选项 */
  showAll?: boolean;
  /** “全部”选项显示的文字 */
  allLabel?: string;
  /** 容器自定义类名 */
  className?: string;
}

/**
 * 通用标签分类选择列表，支持自动折叠/展开
 */
export default function TagTab<T extends Record<string, any>>({
  options = [],
  value,
  onChange,
  label,
  fieldNames,
  showAll = true,
  allLabel = "全部",
  className,
}: FilterTagGroupProps<T>) {
  // 默认字段名
  const labelKey = fieldNames?.label || "label";
  const valueKey = fieldNames?.value || "value";

  const innerRef = useRef<HTMLDivElement | null>(null);
  const [wrapperHeight, setWrapperHeight] = useState("32px");
  const [isExpanded, setIsExpanded] = useState(false);
  const [showExpandBtn, setShowExpandBtn] = useState(false);
  const rafRef = useRef<number | null>(null);
  const resizeObserverRef = useRef<ResizeObserver | null>(null);

  // 计算高度逻辑
  const updateHeight = useCallback(() => {
    const inner = innerRef.current;
    if (!inner) return;

    const fullHeight = inner.offsetHeight;
    if (!fullHeight) return;

    // 获取第一行的高度（取第一个子元素高度，默认为32px）
    const firstChild = inner.firstElementChild as HTMLElement | null;
    const singleRowHeight = firstChild?.offsetHeight || 32;

    // 如果总高度小于等于单行高度（允许1px误差），则不需要展开按钮
    const fitsSingleRow = fullHeight <= singleRowHeight + 2;

    if (fitsSingleRow) {
      setShowExpandBtn(false);
      setWrapperHeight(`${fullHeight}px`);
      if (isExpanded) setIsExpanded(false);
      return;
    }

    setShowExpandBtn(true);
    setWrapperHeight(isExpanded ? `${fullHeight}px` : `${singleRowHeight}px`);
  }, [isExpanded]);

  useEffect(() => {
    updateHeight();
  }, [options, updateHeight]);

  useEffect(() => {
    const inner = innerRef.current;
    if (!inner) return;

    resizeObserverRef.current = new ResizeObserver(() => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => updateHeight());
    });
    resizeObserverRef.current.observe(inner);

    return () => {
      resizeObserverRef.current?.disconnect();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [updateHeight]);

  const handleSelect = (val?: ValueType) => {
    const next = value === val ? undefined : val;
    onChange?.(next);
  };

  const activeClass =
    "bg-[linear-gradient(248deg,_#9091FF_14.46%,_#4F75FF_85.54%)] text-white shadow-sm dark:shadow-none";
  const inactiveClass =
    "bg-[#F2F2F3] text-slate-600 hover:text-primary hover:bg-[#E8E8EA] dark:bg-[#1F2230] dark:text-slate-300 dark:hover:text-slate-100 dark:hover:bg-[#2A2D3A]";

  return (
    <div className={cn("w-full flex items-start gap-4", className)}>
      {label && (
        <div className="shrink-0 h-8 flex items-center text-sm font-medium text-slate-700 dark:text-slate-200">
          {label}
        </div>
      )}

      <div
        className="flex-1 overflow-hidden transition-[height] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] will-change-[height]"
        style={{ height: wrapperHeight }}
      >
        <div ref={innerRef} className="flex flex-wrap gap-x-3 gap-y-2">
          {showAll && (
            <button
              type="button"
              onClick={() => handleSelect(undefined)}
              className={cn(
                "h-8 px-4 rounded-md text-sm flex items-center justify-center cursor-pointer transition-all active:scale-95",
                value === undefined ? activeClass : inactiveClass
              )}
            >
              {allLabel}
            </button>
          )}

          {options.map((item, index) => {
            const itemValue = item[valueKey];
            const itemLabel = item[labelKey];
            const isActive = value === itemValue;

            return (
              <button
                key={itemValue ?? index}
                type="button"
                onClick={() => handleSelect(itemValue)}
                className={cn(
                  "h-8 px-4 rounded-md text-sm flex items-center justify-center cursor-pointer transition-all active:scale-95",
                  isActive ? activeClass : inactiveClass
                )}
              >
                {itemLabel}
              </button>
            );
          })}
        </div>
      </div>

      {showExpandBtn && (
        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          className="shrink-0 pt-1.5 flex items-center gap-1 text-sm text-primary font-medium cursor-pointer hover:opacity-80 transition-opacity dark:text-primary"
        >
          <span>{isExpanded ? "收起" : "展开"}</span>
          <ChevronDown
            className={cn(
              "h-4 w-4 transition-transform duration-300",
              isExpanded ? "-rotate-180" : "rotate-0"
            )}
          />
        </button>
      )}
    </div>
  );
}
