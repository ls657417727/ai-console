"use client"

import { Input } from "@/components/input"
import { Select, SelectContent, SelectTrigger } from "@/components/select"
import { Spinner } from "@/components/spinner"
import { cn } from "@/lib/utils"
import { ChevronDown, ChevronRight, X } from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"

interface Option {
  value: string
  label: string
  children?: Option[]
  isLeaf?: boolean
}

type LoadDataHandler = (option: Option) => void | Promise<void>
type ChangeHandler = (values: string[], options: Option[]) => void
type UpdateColsHandler = (options: Option[]) => void

interface IProps {
  // 是否展示错误态边框（通常用于表单校验失败）
  error?: boolean
  // 输入框占位文案（selectPlaceholder 未传时作为兜底）
  placeholder?: string
  // 默认选中路径（按层级顺序传入 Option[]，用于回填）
  defaultValue?: Option[]
  // 级联数据源（根节点数组）
  options: Option[]
  // 是否显示清空按钮（右侧 X）
  close?: boolean
  // 异步加载子节点方法：点击未加载的非叶子节点时触发
  loadData?: LoadDataHandler
  // 选择变更回调：返回 [value 路径, option 路径]
  onChange?: ChangeHandler
  // 触发器自定义 className（用于外部样式扩展）
  selectClass?: string
  // 触发器输入框占位文案（优先级高于 placeholder）
  selectPlaceholder?: string
  // 是否允许选择任意层级节点（false 时仅允许叶子节点提交）
  allowAnyLevel?: boolean
  // 禁用态：禁用展开、选择和清空
  disabled?: boolean
  // 空数据文案（不传时使用“暂无数据”）
  noDataText?: string
  // 默认占位文案（无 placeholder/selectPlaceholder 时兜底）
  fallbackPlaceholder?: string
}

interface ItemProps {
  isAsyncMode: boolean
  value?: string
  option: Option
  isHovered: boolean
  isActive: boolean
  onHover: (o: Option, isLeaf: boolean) => void
  onClick: (o: Option, isLeaf: boolean) => void
}

interface ColumnProps {
  id?: string
  isAsyncMode: boolean
  value: string
  options: Option[]
  noDataText: string
  onHover: (o: Option, isLeaf: boolean) => void
  onClick: (o: Option, isLeaf: boolean) => void
}

const ITEM_BASE_CLASS =
  "relative flex w-full select-none items-center justify-between rounded-sm px-2 py-1.5 text-sm outline-none transition-colors cursor-pointer data-[disabled]:pointer-events-none data-[disabled]:opacity-50"
const ITEM_INTERACTION_CLASS =
  "hover:bg-[#EBF0FF] data-[focus=true]:bg-[#EBF0FF] data-[hovered=true]:bg-[#EBF0FF] dark:hover:bg-gray-700 dark:data-[focus=true]:bg-gray-700 dark:data-[hovered=true]:bg-gray-700"
const ITEM_ACTIVE_CLASS = "text-primary bg-[#DCE8FF] dark:bg-gray-700"
const COLUMN_CLASS = "min-w-[14rem] flex-1 border-l first:border-none max-h-80 overflow-y-auto p-1 flex flex-col gap-1"
const NO_DATA_CLASS = "w-full h-[30px] flex items-center justify-center text-xs text-muted-foreground"
const TRIGGER_BASE_CLASS = "group relative pr-10 data-[placeholder]:text-inherit"
const RIGHT_ICON_WRAP_CLASS = "absolute right-3 top-1/2 z-10 -translate-y-1/2 flex items-center justify-center"
const ARROW_ICON_CLASS = "size-4 opacity-50 transition-opacity"
const CLEAR_ICON_CLASS = "size-[14px] rounded-full bg-border p-0.5 text-[#666] transition-opacity"
const CONTENT_CLASS = "w-auto min-w-[var(--radix-select-trigger-width)] max-w-[90vw] overflow-x-auto p-0"
const CONTENT_VIEWPORT_CLASS = "w-max min-w-[var(--radix-select-trigger-width)]"
const COLUMNS_CLASS = "flex min-h-10 min-w-full"

const hasChildren = (option: Option) => Boolean(option.children && option.children.length !== 0)
const isLeafOption = (option: Option) => (option.isLeaf === false ? false : !hasChildren(option))

const buildColumnsFromPath = (values: Option[], options: Option[]): Option[][] => {
  const columns: Option[][] = [options]
  let currentOptions = options

  values.forEach((selected) => {
    const matched = currentOptions.find((option) => option.value === selected.value)
    if (!matched) return
    currentOptions = matched.children || []
    if (matched.children) {
      columns.push(currentOptions)
    }
  })

  return columns
}

const CascaderItem = ({ isAsyncMode, value, option, isHovered, isActive = false, onHover, onClick }: ItemProps) => {
  const [loading, setLoading] = useState(false)
  const isLeaf = isLeafOption(option)

  const handleClick = () => {
    const needsAsyncLoad = isAsyncMode && !hasChildren(option)
    if (needsAsyncLoad && !isLeaf) {
      setLoading(true)
    }
    onClick(option, isLeaf)
  }

  useEffect(() => {
    setLoading(false)
  }, [option.children])

  return (
    <div
      data-focus={value === option.value}
      data-hovered={isHovered}
      className={cn(ITEM_BASE_CLASS, ITEM_INTERACTION_CLASS, isActive && ITEM_ACTIVE_CLASS)}
      onMouseEnter={() => onHover(option, isLeaf)}
      onClick={handleClick}
    >
      <span className="block min-w-0 flex-1 truncate" title={option.label}>
        {option.label}
      </span>
      <div className="flex items-center gap-1 text-muted-foreground">
        {!isLeaf && (loading ? <Spinner className="size-4 text-foreground" /> : <ChevronRight className="size-4" />)}
      </div>
    </div>
  )
}

const CascaderColumn = ({ id, isAsyncMode, value, options, noDataText, onHover, onClick }: ColumnProps) => {
  const [hoveredOption, setHoveredOption] = useState<Option | null>(null)

  const handleHover = useCallback(
    (option: Option, isLeaf: boolean) => {
      setHoveredOption(option)
      onHover(option, isLeaf)
    },
    [onHover],
  )

  return (
    <div className={COLUMN_CLASS}>
      {options.map((option, index) => (
        <CascaderItem
          isAsyncMode={isAsyncMode}
          value={value}
          option={option}
          key={`${option.value}-${index}-${id ?? "col"}`}
          isHovered={hoveredOption?.value === option.value}
          isActive={value === option.value}
          onHover={handleHover}
          onClick={onClick}
        />
      ))}
      {options.length === 0 && <div className={NO_DATA_CLASS}>{noDataText}</div>}
    </div>
  )
}

export default function Cascader({
  error = false,
  selectClass = "",
  close = false,
  placeholder = "",
  selectPlaceholder,
  defaultValue = [],
  options,
  loadData,
  onChange,
  allowAnyLevel = false,
  disabled = false,
  noDataText = "暂无数据",
  fallbackPlaceholder = "请选择",
}: IProps) {
  const [open, setOpen] = useState(false)
  const [values, setValues] = useState<Option[]>(defaultValue)
  const [cols, setCols] = useState<Option[][]>(() => buildColumnsFromPath(defaultValue, options))
  const selectOptionsRef = useRef<Option[]>([...defaultValue])
  const updateCols = useRef<UpdateColsHandler | null>(null)

  const isAsyncMode = Boolean(loadData)
  const optionsRef = useRef<Option[]>(options)
  const defaultValueRef = useRef<Option[]>(defaultValue)
  const isAsyncModeRef = useRef(isAsyncMode)

  optionsRef.current = options
  defaultValueRef.current = defaultValue
  isAsyncModeRef.current = isAsyncMode

  const syncFromDefaultValue = useCallback((nextDefaultValue: Option[]) => {
    const nextValues = [...nextDefaultValue]
    setValues(nextValues)
    selectOptionsRef.current = [...nextValues]
    setCols(buildColumnsFromPath(nextValues, optionsRef.current))
  }, [])

  const resetSelection = useCallback(
    (silent = false) => {
      setValues([])
      selectOptionsRef.current = []
      setCols(buildColumnsFromPath([], options))
      if (!silent) {
        onChange?.([], [])
      }
    },
    [onChange, options],
  )

  const commitSelection = useCallback(() => {
    const selectedPath = [...selectOptionsRef.current]
    const nextValues = selectedPath.map((item) => item.value)
    setValues(selectedPath)
    onChange?.(nextValues, selectedPath)
    setOpen(false)
  }, [onChange])

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (disabled) return
      setOpen(nextOpen)
    },
    [disabled],
  )

  const handleHover = useCallback(
    (option: Option, isLeaf: boolean, colIndex: number) => {
      if (disabled) return

      const needsAsyncLoad = isAsyncMode && !hasChildren(option)
      if (!(needsAsyncLoad || isLeaf)) {
        setCols((prevCols) => {
          const nextCols = prevCols.slice(0, colIndex + 1)
          nextCols[colIndex + 1] = option.children ?? []
          return nextCols
        })
      }

      selectOptionsRef.current.splice(colIndex + 1)
      selectOptionsRef.current[colIndex] = option
    },
    [disabled, isAsyncMode],
  )

  const tryLoadData = useCallback(
    (option: Option) => {
      if (!loadData) return
      const needsAsyncLoad = !hasChildren(option)
      if (!needsAsyncLoad) return

      const selectedPath = selectOptionsRef.current
      updateCols.current = (nextOptions: Option[]) => {
        setCols(buildColumnsFromPath(selectedPath, nextOptions))
      }
      return loadData(option)
    },
    [loadData],
  )

  const handleClick = useCallback(
    (option: Option, isLeaf: boolean) => {
      if (disabled) return

      if (!isLeaf && !allowAnyLevel) {
        return tryLoadData(option)
      }
      if (allowAnyLevel || isLeaf) {
        commitSelection()
      }
    },
    [allowAnyLevel, commitSelection, disabled, tryLoadData],
  )

  const handleClearClick = useCallback(() => {
    if (disabled) return
    resetSelection(false)
  }, [disabled, resetSelection])

  const canClear = close && values.length !== 0 && !disabled
  const resolvedPlaceholder = selectPlaceholder?.trim() || placeholder || fallbackPlaceholder

  useEffect(() => {
    if (disabled) {
      setOpen(false)
    }
  }, [disabled])

  useEffect(() => {
    syncFromDefaultValue(defaultValue)
  }, [defaultValue, syncFromDefaultValue])

  useEffect(() => {
    updateCols.current?.(options)
    if (!isAsyncModeRef.current) {
      if (defaultValueRef.current.length === 0) {
        setValues([])
        selectOptionsRef.current = []
        setCols(buildColumnsFromPath([], options))
      } else {
        setCols(buildColumnsFromPath([...defaultValueRef.current], options))
      }
    }
    updateCols.current = null
  }, [options])

  return (
    <Select open={open} onOpenChange={handleOpenChange}>
      <SelectTrigger
        showIcon={false}
        disabled={disabled}
        className={cn(TRIGGER_BASE_CLASS, error && "border-red-500", disabled && "opacity-60 cursor-not-allowed", selectClass)}
      >
        <Input
          className="border-none bg-transparent px-0 pr-1 focus-visible:ring-0"
          placeholder={resolvedPlaceholder}
          readOnly
          disabled={disabled}
          value={values.map((item) => item.label).join("/")}
        />
        <span className={RIGHT_ICON_WRAP_CLASS}>
          {canClear && (
            <X
              className={cn(CLEAR_ICON_CLASS, "absolute opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto")}
              width={14}
              height={14}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={handleClearClick}
            />
          )}
          <ChevronDown className={cn(ARROW_ICON_CLASS, canClear && "group-hover:opacity-0")} />
        </span>
      </SelectTrigger>
      <SelectContent className={CONTENT_CLASS} viewportClassName={CONTENT_VIEWPORT_CLASS} align="start">
        {cols.length ? (
          <div className={COLUMNS_CLASS}>
            {cols.map((columnOptions, index) => (
              <CascaderColumn
                id={`col_options_${index}`}
                key={`col_options_${index}`}
                isAsyncMode={isAsyncMode}
                value={values[index]?.value || ""}
                options={columnOptions}
                noDataText={noDataText}
                onHover={(option, isLeaf) => handleHover(option, isLeaf, index)}
                onClick={handleClick}
              />
            ))}
          </div>
        ) : (
          <div className={NO_DATA_CLASS}>{noDataText}</div>
        )}
      </SelectContent>
    </Select>
  )
}
