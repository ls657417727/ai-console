import React, { useEffect, useRef, useState } from "react"
import { Button, Checkbox, Popover, PopoverContent, PopoverTrigger } from "@gce/ui";
import { useTranslation } from "react-i18next";
import EmptyComp from "../common/empty-comp";
import InputClear from "@gce/ui/custom/input-clear";
import { ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";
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
      <PopoverTrigger disabled={disabled} className={cn("group bg-background/80! border", value?.length > 1 ? 'h-auto' : '')} asChild>
        <Button variant="outline" className="w-full justify-between px-3! bg-transparent  hover:text-text-primary">
          <div className="flex flex-wrap gap-x-1 gap-y-2 overflow-auto max-h-20">
            {value?.length > 0
              ?
              value.map((item, index) => {
                return <div key={index} className="border flex items-center rounded-xl h-6 text-text-regular bg-layout mr-1 p-2 text-xs"
                >
                  {findName(item)}
                  <span className="hover:text-primary transition-colors" onClick={(e) => { e.stopPropagation(); handleMultiSelectToggle(item) }}>
                    <X className="size-[14px]" size={14}></X>
                  </span>
                </div>
              })
              :
              <span className="text-muted-foreground">{placeholder || `${t('common.pleaseSelect')}`}</span>
            }
          </div>
          {close && <InputClear className="group-hover:opacity-100 opacity-0 z-2" value={value.toString()} onClick={(e) => { e.stopPropagation(); onValueChange?.(undefined) }}></InputClear>}
          <ChevronDown className="text-text-primary/50 h-5 w-5 min-w-5 opacity-80 z-1" />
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
            className="flex items-center space-x-2 px-3 py-2 hover:bg-layout cursor-pointer"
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
