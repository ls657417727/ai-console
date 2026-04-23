import React, { useEffect, useRef, useState } from "react"
import { Button, Checkbox, Popover, PopoverContent, PopoverTrigger } from "@gce/ui";
import { useTranslation } from "react-i18next";
import EmptyComp from "../common/empty-comp";
import InputClear from "@gce/ui/custom/input-clear";
import { ChevronDownIcon, X } from "lucide-react";
import { cn, isNotEmpty } from "@/lib/utils";
interface MultiSelectProps {
  name?: string,
  value?: string[] | number[],
  close?: boolean,
  disabled?: boolean,
  options?: { label: string, value: string }[],
  showSearch?: boolean;
  placeholder?: string;
  inputPlaceholder?: string;
  /**下拉关闭打开事件 */
  onOpenChange?: (open: boolean) => void,
  /**下拉框事件值，需要外部处理下拉数据 */
  onValueChange?: (value?: string[] | number[]) => void,
  /**搜索框事件，需要外部处理下拉数据 */
  onInputChange?: (value: React.ChangeEvent<HTMLInputElement>) => void,
  selectClass?: string,
  contentClass?: string,
}
/**单选下拉 */
const _MultiSelect: React.FC<MultiSelectProps> = ({
  value = [],
  options = [],
  placeholder = '',
  onValueChange,
  close = true,
  disabled = false,
}) => {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false);
  const [popoverWidth, setPopoverWidth] = useState<number | undefined>(undefined);
  const showClear = Boolean(close) && Boolean(onValueChange) && isNotEmpty(value)
  const handleMultiSelectToggle = (optionValue: string | number) => {
    const currentValues = value || []
    const newValues = currentValues.includes(optionValue as never)
      ? currentValues.filter((v: any) => v !== optionValue)
      : [...currentValues, optionValue]
    onValueChange?.(newValues as any)
  }
  const findName = (value: string | number) => {
    const findItem = options.find((item) => item.value === value)
    return findItem?.label || ''
  }
  const displayTagLimit = 2
  const visibleValues = value.slice(0, displayTagLimit)
  const hiddenCount = Math.max(value.length - displayTagLimit, 0)
  const selectedTitle = value.map((item) => findName(item)).filter(Boolean).join("、")
  const triggerRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (open && triggerRef.current) {
      // 使用 getBoundingClientRect 更准确（包含 padding/border）
      const width = triggerRef.current.getBoundingClientRect().width;
      setPopoverWidth(width);
    }
  }, [open]);
  return <Popover open={open} onOpenChange={setOpen}>
    <div ref={triggerRef} className={cn("relative w-full", disabled && 'cursor-not-allowed')}>
      <PopoverTrigger
        disabled={disabled}
        className="group bg-background dark:bg-input border focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-2 data-[state=open]:border-ring data-[state=open]:ring-ring/50 data-[state=open]:ring-2"
        asChild
      >
        <Button variant="outline" className="shadow-none p-0 h-8 border-input w-full justify-between px-3! bg-transparent  hover:text-text-primary">
          <div className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden text-left" title={value?.length > 0 ? selectedTitle : undefined}>
            {value?.length > 0
              ?
              <>
                {visibleValues.map((item, index) => {
                  const label = findName(item)
                  return <div key={index} className="border flex items-center rounded-sm h-5 max-w-[120px] text-text-regular px-1.5 bg-layout text-[10px]"
                    title={label}
                  >
                    <span className="truncate">{label}</span>
                    <span className="hover:text-primary transition-colors" onClick={(e) => { e.stopPropagation(); handleMultiSelectToggle(item) }}>
                      <X className="size-[12px]" size={14}></X>
                    </span>
                  </div>
                })}
                {hiddenCount > 0 && <span className="border flex items-center rounded-sm h-5 text-text-regular px-1.5 bg-layout text-[10px]">
                  +{hiddenCount}
                </span>}
              </>
              :
              <span className="text-muted-foreground block min-w-0 max-w-full truncate">{placeholder || `${t('common.pleaseSelect')}`}</span>
            }
          </div>
          {showClear && <InputClear
            disabled={disabled}
            value={value}
            className="opacity-0 pointer-events-none z-[2] transition-opacity group-hover:opacity-100 group-hover:pointer-events-auto group-data-[state=open]:opacity-0 group-data-[state=open]:pointer-events-none"
            onClick={() => onValueChange?.(undefined)}
          ></InputClear>}
          <ChevronDownIcon className={cn(
            "text-muted-foreground size-4 z-1 transition-opacity",
            showClear && "opacity-100 group-hover:opacity-0 group-data-[state=open]:opacity-100"
          )} />
        </Button>

      </PopoverTrigger>
    </div>
    {/* onWheel组织向上冒泡行为 */}
    <PopoverContent onWheel={(e) => e.stopPropagation()} style={{
      width: popoverWidth ? `${popoverWidth}px` : 'auto', //同步宽度
    }} className="w-full min-w-[200px] max-w-[700px] p-0 rounded-md overflow-hidden" align="start">
      <div className="max-h-60 overflow-auto">
        {options?.map((option, index) => (
          <div
            key={index}
            className="flex items-center space-x-2 px-3 py-2 hover:bg-accent hover:text-accent-foreground cursor-pointer"
            onClick={() => handleMultiSelectToggle(option.value)}
          >
            <div className="flex h-4 w-4 items-center justify-center">
              {value?.includes(option.value as never) && <Checkbox defaultChecked /> /* && <Check className="h-3 w-3 text-primary" /> */}
              {!value?.includes(option.value as never) && <Checkbox checked={false} />}
            </div>
            <span className="text-sm">{option.label}</span>
          </div>
        ))}

      </div>

      {options.length === 0 && <div className="w-[200px] p-3 flex items-center justify-center">
        <EmptyComp className="w-[100px]"></EmptyComp>
      </div>}
    </PopoverContent>
  </Popover>
}
const MultiSelect = React.memo(_MultiSelect)
export default MultiSelect
