import { Check, X } from "lucide-react"
import React, { useEffect, useRef, useState } from "react"
import { Badge, Select, SelectContent, SelectTrigger } from "@gce/ui"
import { cn } from "@/lib/utils"
import { debounce } from 'lodash-es'
import { SearchInput } from "./input-search"

const MultiItem: React.FC<
  { active: boolean; children: React.ReactNode; value: string; onClick: (value: string, label: string) => void }
> = ({ active, children, value, onClick }) => {

  return <div
    key={value}
    className={`relative flex w-full cursor-default select-none items-center rounded-md py-1.5 pl-2 pr-8 mb-1 text-sm outline-none transition-colors hover:bg-muted/60 hover:text-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 break-all
    ${active && 'bg-primary/10 text-primary hover:bg-primary/15'}`}
    onClick={() => { onClick(value, children as string) }}
  >
    <span className="absolute right-2 flex h-3.5 w-3.5 items-center justify-center">
      {active && <Check className="h-4 w-4"></Check>}
    </span>
    {children}
  </div>
}
interface Option {
  label: string;
  value: string;
}

type MultiValues = Option[] | string[];

interface BaseProps<T> {
  /** 多选 */
  id?: string;
  multiple?: boolean;
  error?: boolean;
  errorKeys?: string[];
  /** 限制最大高度，内部滚动 */
  scroll?: boolean;
  disabled?: boolean;
  className?: string;
  contentClassName?: string;
  footerSticky?: boolean;
  footerClassName?: string;
  options: Option[];
  children?: React.ReactNode;
  placeholder?: string;
  searchPlaceholder?: string;
  tabs?: React.ReactNode;
  hideSearch?: boolean;
  /** 锁定不可修改的值 */
  lockedValues?: string[];
  close?: boolean;
  onLoad?: () => void;
  onSearch?: (name: string) => void;
  onChange?: (value: T) => void;
}

// onScrollLoad有值表示开启分页、异步检索
interface ScrollLoadProps extends BaseProps<Option[]> {
  onScrollLoad: (name: string) => void;
  value?: Option[];
  defaultValue?: Option[];
}

interface NonScrollLoadProps extends BaseProps<string[]> {
  onScrollLoad?: undefined;
  value?: string[];
  defaultValue?: string[];
}

type IProps = ScrollLoadProps | NonScrollLoadProps;

const MultiSelect = ({
  id = `${Date.now()}`,
  error = false,
  errorKeys = [],
  multiple = false,
  className,
  contentClassName,
  value = [],
  scroll = false,
  footerSticky = false,
  footerClassName,
  close = false,
  defaultValue = [],
  options = [],
  children = null,
  placeholder = '',
  searchPlaceholder = '',
  lockedValues = [],
  tabs = null,
  hideSearch = false,
  onSearch,
  onLoad,
  onScrollLoad,
  onChange, ...props
}: IProps) => {

  const [values, setValues] = React.useState<MultiValues>(defaultValue)
  const [optionFilter, setOptionFilter] = React.useState<Option[]>(options)
  const [created, creatInput] = useState(false)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const emitChange = (nextValues: MultiValues) => {
    if (onScrollLoad) {
      (onChange as ((value: Option[]) => void) | undefined)?.(nextValues as Option[])
      return
    }
    (onChange as ((value: string[]) => void) | undefined)?.(nextValues as string[])
  }

  useEffect(() => {
    setValues(value)
  }, [value])

  useEffect(() => {
    // if (onScrollLoad) {
    setOptionFilter(options);
    // }
  }, [options]);

  // delete
  const getValue = (item: Option | string) =>
    typeof item === "string" ? item : item.value
  const getLabel = (item: Option | string) =>
    typeof item === "string" ? item : item.label
  const handleDelete = (value: string) => {
    const newValues = (values as Array<Option | string>).filter(
      (item) => getValue(item) !== value
    )
    setValues(newValues as MultiValues)
    emitChange(newValues as MultiValues)
  }
  // add
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const handleSwitch = (value: string, label: string) => {
    if (lockedValues.includes(value)) {
      return
    }

    const updateValues = (newValues: MultiValues) => {
      setValues(newValues);
      emitChange(newValues);
    };

    // 单选
    if (!multiple) {
      const newValues = onScrollLoad ? [{ label, value }] : [value]
      updateValues(newValues);
      // 关闭弹窗
      const element = triggerRef.current;
      if (element) {
        // 创建 PointerEvent
        const event = new PointerEvent('pointerdown', {
          bubbles: true,
          cancelable: true,
          pointerId: 1,
          pointerType: 'mouse'
        });
        element.dispatchEvent(event);
      }
      return
    }

    if (onScrollLoad) {
      const currentValues = values as Option[]
      const newValues = currentValues.some(item => item.value === value)
        ? currentValues.filter(item => item.value !== value)
        : [...currentValues, { label, value }];
      updateValues(newValues);
    } else {
      const currentValues = values as string[]
      const newValues = currentValues.includes(value)
        ? currentValues.filter(item => item !== value)
        : [...currentValues, value];
      updateValues(newValues);
    }
  }

  // search
  const handleSearch = debounce((e: React.ChangeEvent<HTMLInputElement>) => {
    const newValues = options.filter((item) => {
      return item.label.toLowerCase().indexOf(e.target.value.trim().toLowerCase()) !== -1
    })
    setOptionFilter(newValues)
    onSearch?.(inputRef.current?.value || '')
  }, 500)

  // scroll laod
  const footerRef = useRef<HTMLDivElement | null>(null)
  useEffect(function () {
    if (!created) return
    if (!footerRef.current) return
    if (!onScrollLoad) return // 不绑定滚动事件

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          // console.log('div is in the viewport!');
          onScrollLoad?.(inputRef.current?.value || '')
        }
      });
    }, {
      // root: null, // 视口
      rootMargin: '0px', // 视口的边距
      threshold: 0.1 // 目标元素超过视口的10%即触发回调
    });

    // 开始观察目标元素
    const footerElement = footerRef.current
    if (!footerElement) return
    observer.observe(footerElement);

    return () => observer.unobserve(footerElement);
  }, [created])

  const handleClearClick = () => {
    setValues([])
    emitChange([])
  }

  const autoHeight = multiple && !scroll

  return <Select
    {...props}
    required
    onOpenChange={(e) => {
      creatInput(e);
      if (e) {
        onLoad?.();
        setOptionFilter(options);
      }
    }}
  >
    <SelectTrigger
      className={cn(
        `group min-h-9 py-1 ${error && 'border-red-500'} ${scroll ? 'max-h-24 overflow-y-auto items-start pt-1.5' : 'h-auto'}`,
        autoHeight ? 'items-start !h-auto' : '',
        className
      )}
      ref={triggerRef}
    >
      {
        !multiple && (values.length ? (
          <span className="text-foreground">
            {onScrollLoad
              ? getLabel((values as Option[])[0])
              : options.find(op => op.value === (values as string[])[0])?.label}
          </span>
        ) : placeholder)
      }
      {
        multiple && (values.length ? (
          onScrollLoad ? <div className="flex flex-wrap w-full">
            {
              (values as Option[]).map(item =>
                <Badge onPointerDown={(e) => e.stopPropagation()} key={item.value}
                  className={`flex whitespace-normal items-center gap-1 select-none rounded-md border border-primary/20 bg-primary/10 text-primary hover:bg-primary/15 hover:border-primary/30 m-[2px] ${errorKeys.includes(item.value) && 'bg-destructive/10 text-destructive border-destructive/40'}`}>
                  {item.label}
                  {lockedValues.includes(item.value) || (
                    <button
                      type="button"
                      className="inline-flex items-center justify-center"
                      onPointerDownCapture={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                      }}
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        handleDelete(item.value)
                      }}
                    >
                      <X className="h-3 w-3 min-w-3 cursor-pointer" />
                    </button>
                  )}
                </Badge>
              )
            }
          </div> : <div className="flex flex-wrap w-full">
            {
              // 使用key反推label
              options.filter(option => (values as string[]).includes(option.value)).map(option =>
                <Badge onPointerDown={(e) => e.stopPropagation()} key={option.value} className="flex whitespace-normal items-center gap-1 select-none rounded-md border border-primary/20 bg-primary/10 text-primary hover:bg-primary/15 hover:border-primary/30 m-[2px] break-all">
                  {option.label}
                  {lockedValues.includes(option.value) || (
                    <button
                      type="button"
                      className="inline-flex items-center justify-center"
                      onPointerDownCapture={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                      }}
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        handleDelete(option.value)
                      }}
                    >
                      <X className="h-3 w-3 min-w-3 cursor-pointer" />
                    </button>
                  )}
                </Badge>
              )
            }
          </div>)
          : placeholder)
      }
      {close && values.length !== 0 && <X
        className="group-hover:block hidden bg-border text-muted-foreground rounded-full p-0.5 min-w-[14px] mt-1"
        width={14}
        height={14}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={handleClearClick}
      />}
    </SelectTrigger>
    <SelectContent className={cn(contentClassName, 'overflow-visible')}>
      <div className="p-2">
        {tabs}
        {!hideSearch && <SearchInput id={id} ref={inputRef} inputClassName="h-8 dark:border-gray-700" placeholder={searchPlaceholder} onChange={handleSearch} iconClassName="w-4 h-4" />}
      </div>
      <div className="mt-2 max-w-96">
        {
          optionFilter.map((item) => (
            <MultiItem
              active={(values as Array<Option | string>).some(val => getValue(val) === item.value)}
              value={item.value}
              onClick={handleSwitch}
            >{item.label}</MultiItem>
          ))
        }
        <div ref={footerRef} style={{ height: 20 }}></div>
      </div>
      {children && (
        <div
          className={cn(
            'px-2 pb-2 pt-2',
            footerSticky ? 'sticky bottom-[-4px] bg-background/95 backdrop-blur border-t border-border/40' : '',
            footerClassName
          )}
        >
          {children}
        </div>
      )}
    </SelectContent>
  </Select>
}

MultiSelect.displayName = 'MultiSelect'

export default MultiSelect
