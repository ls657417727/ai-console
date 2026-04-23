import { useEffect, useState, type ReactNode, type FormEvent, useMemo, useCallback, useRef } from "react"
import { Button } from "@gce/ui/components/button"
import { Input } from "@gce/ui/components/input"
import { Label } from "@gce/ui/components/label"
import { SelectItem } from "@gce/ui/components/select"
import { ChevronDown, X } from "lucide-react"
import { useTranslation } from "react-i18next"
import SelectComp from "../select/select"
import MultiSelect from "../select/multi-select"
import DrillingTree from "../drilling-tree"
import { orgOrgTreeGet } from "@/servers"
import { DateRangePicker, Popover, PopoverContent, PopoverTrigger } from "@gce/ui"
import { cn } from "@/lib/utils"
import InputClear from "@gce/ui/custom/input-clear"
import { SearchInput } from "../common/input-search"
import Tree from "../tree"
import { ArrowClockwiseIcon, FunnelIcon } from "@phosphor-icons/react"
import { enUS, zhCN } from "date-fns/locale"

type SearchTreeFieldConfig = {
  treeData: Record<string, any>[]
  fieldNames?: {
    key?: string
    title?: string
    children?: string
  }
  multiple?: boolean
  checkStrictly?: boolean
  defaultExpandedAll?: boolean
  searchPlaceholder?: string
}
type SearchFieldRenderContext<T = Record<string, any>> = {
  field: SearchField<T>
  value: any
  onChange: (value: any, searchMode?: 'debounce' | 'immediate') => void
}
interface SearchField<T = Record<string, any>> {
  key: Exclude<keyof T, symbol>;
  label?: string
  type: "input" | "searchInput" | "select" | "multiSelect" | "date" | "dateRange" | 'orgTree' | 'multiOrgTree' | 'tree' | 'slot';
  /** @deprecated 使用 showTime 代替 */
  withTime?: boolean;
  showTime?: boolean | { format?: string }
  format?: string
  valueFormat?: string
  /** 单独配置搜索项宽度，优先级高于 layout.width */
  itemWidth?: string | number
  placeholder?: string
  inputPlaceholder?: string
  options?: { label: string; value: boolean | string | number | any[] }[]
  allowClear?: boolean
  defaultValue?: any
  /**是否显示label默认false */
  showLabel?: boolean
  /**type 等于slot时，自定义渲染组件 */
  render?: (context: SearchFieldRenderContext<T>) => ReactNode
  /**type 等于tree时，树组件配置 */
  tree?: SearchTreeFieldConfig

  layout?: {
    /**默认24，占一行 */
    span?: number;
    /**默认6 */
    lg?: 6 | 8 | 12;
    /**默认8 */
    md?: 6 | 8 | 12;
    /**默认12 */
    sm?: 6 | 8 | 12;
    width?: string | number;
  };
}

export type TableFormSearchConfig<T = any> = {
  searchFields: SearchField<T>[]
}
export interface SearchFormProps<T = any> {
  options: TableFormSearchConfig<T>;
  onSearch?: (values: Record<string, any>) => void
  onReset?: () => void
  /**搜索条件依赖外部需要绑定事件 */
  onChange?: (values: Record<string, any>) => void
  loading?: boolean
  className?: string
  labelWidth?: string
  /**表单过多，是否展开折叠,默认true,需设置visibleThreshold 从第几个表单开始折叠 */
  expand?: boolean;
  /**从第几个表单开始隐藏，默认4，需设置expand=true  */
  visibleThreshold?: number;
  showActions?: boolean

}

function SearchTreeField({
  field,
  value,
  onChange,
}: {
  field: SearchField
  value: any
  onChange: (value: any) => void
}) {
  const [searchValue, setSearchValue] = useState("")
  const multiple = field.tree?.multiple ?? false
  const { t } = useTranslation()
  const fieldNames = useMemo(
    () => ({
      key: "id",
      title: "name",
      children: "children",
      ...field.tree?.fieldNames,
    }),
    [field.tree?.fieldNames],
  )

  const selectedKeys = multiple
    ? Array.isArray(value) ? value : []
    : value !== undefined && value !== null && value !== "" ? [value] : []

  const treeLabelMap = useMemo(() => {
    const labelMap = new Map<string | number, string>()
    const keyField = fieldNames.key
    const titleField = fieldNames.title
    const childrenField = fieldNames.children

    const loop = (nodes: Record<string, any>[] = []) => {
      nodes.forEach((node) => {
        labelMap.set(node[keyField], node[titleField] ?? String(node[keyField]))
        loop(node[childrenField] || [])
      })
    }

    loop(field.tree?.treeData || [])
    return labelMap
  }, [field.tree?.treeData, fieldNames])

  const getNodeLabel = (key: string | number) => {
    return treeLabelMap.get(key) || String(key)
  }

  const handleClear = (key?: string | number) => {
    if (key === undefined) {
      onChange(multiple ? [] : undefined)
      return
    }

    const nextValues = selectedKeys.filter((item) => item !== key)
    onChange(nextValues.length > 0 ? nextValues : undefined)
  }

  return (
    <Popover>
      <div className="relative w-full">
        <PopoverTrigger className={cn(
          "group bg-background/80! border border-input focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-2 data-[state=open]:border-ring data-[state=open]:ring-ring/50 data-[state=open]:ring-2",
          selectedKeys.length > 1 ? "h-auto" : "",
          !multiple && "h-8"
        )} asChild>
          <Button variant="outline" className="shadow-none w-full justify-between px-3! bg-transparent hover:text-text-primary">
            <div className={cn("flex flex-wrap gap-x-1 gap-y-2 max-h-20 text-left", selectedKeys.length > 0 && multiple ? "overflow-auto" : "overflow-hidden")}>
              {selectedKeys.length > 0 ? (
                multiple ? (
                  selectedKeys.map((item, index) => (
                    <div key={`${item}-${index}`} className="border flex items-center rounded-xl h-6 max-w-full text-text-regular bg-layout mr-1 p-2 text-xs">
                      <span className="truncate">{getNodeLabel(item)}</span>
                      <span className="hover:text-primary transition-colors" onClick={(e) => { e.stopPropagation(); handleClear(item) }}>
                        <X className="size-[14px]" size={14} />
                      </span>
                    </div>
                  ))
                ) : (
                  <span className="text-text-regular block min-w-0 max-w-full truncate">{getNodeLabel(selectedKeys[0])}</span>
                )
              ) : (
                <span className="text-muted-foreground block min-w-0 max-w-full truncate">{field.placeholder || `${t("common.pleaseSelect")}${field.label || ""}`}</span>
              )}
            </div>
            <InputClear className="group-hover:opacity-100 opacity-0 z-2" value={selectedKeys.join(",")} onClick={(e) => { e.stopPropagation(); handleClear() }} />
            <ChevronDown className="text-text-primary/50 h-5 w-5 min-w-5 opacity-80 z-1" />
          </Button>
        </PopoverTrigger>
      </div>
      <PopoverContent className="p-3 w-[360px]" align="start">
        <div className="flex flex-col gap-3">
          <SearchInput
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            placeholder={field.tree?.searchPlaceholder || t("common.pleaseInput")}
            className="w-full"
            inputClassName="w-full"
          />
          <div className="max-h-[280px] overflow-auto">
            <Tree
              className="w-full"
              treeData={field.tree?.treeData || []}
              fieldNames={fieldNames}
              checkable={multiple}
              selectable={!multiple}
              checkStrictly={field.tree?.checkStrictly ?? true}
              defaultExpandedAll={field.tree?.defaultExpandedAll ?? true}
              checkedKeys={multiple ? selectedKeys : undefined}
              selectedKeys={!multiple ? selectedKeys : undefined}
              searchValue={searchValue}
              onCheck={(checkedKeys) => onChange(checkedKeys)}
              onSelect={(selectedKeys) => onChange(selectedKeys[0])}
            />
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}

export default function TableFormSearch({ options, onSearch, expand = true, visibleThreshold = 4, showActions = true, onReset, onChange, loading = false, className, labelWidth = '80px' }: SearchFormProps) {
  const { t, i18n } = useTranslation()
  const datePickerLocale = useMemo(() => {
    const language = (i18n.language || "").toLowerCase()
    if (language.startsWith("zh")) {
      return zhCN
    }
    return enUS
  }, [i18n.language])

  const buildDefaultValuesByFields = useCallback((fields: SearchField[]) => {
    const nextValues: Record<string, any> = {}
    fields.forEach((field) => {
      nextValues[String(field.key)] = field.defaultValue !== undefined ? field.defaultValue : undefined
    })
    return nextValues
  }, [])

  const buildDefaultValues = useCallback(() => {
    return buildDefaultValuesByFields(options.searchFields)
  }, [buildDefaultValuesByFields, options.searchFields])

  const toFilteredValues = useCallback((values: Record<string, any>) => {
    return Object.entries(values).reduce((acc, [key, value]) => {
      if (value !== undefined && value !== null && value !== '' && (!Array.isArray(value) || value.length > 0)) {
        acc[key] = value
      }
      return acc
    }, {} as Record<string, any>)
  }, [])

  const isEmptyValue = useCallback((value: any) => {
    if (value === undefined || value === null || value === '') {
      return true
    }
    if (Array.isArray(value) && value.length === 0) {
      return true
    }
    return false
  }, [])

  const [isSpinning, setIsSpinning] = useState(false)
  const [hasStarted, setHasStarted] = useState(false)
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false)
  const [formValues, setFormValues] = useState<Record<string, any>>(() => buildDefaultValues())
  const [advancedDraftValues, setAdvancedDraftValues] = useState<Record<string, any>>({})

  const shouldShowAdvanced = expand && options.searchFields.length >= visibleThreshold
  const splitIndex = Math.max(visibleThreshold - 1, 0)
  const quickFields = useMemo(() => {
    if (!shouldShowAdvanced) {
      return options.searchFields
    }
    return options.searchFields.slice(0, splitIndex)
  }, [options.searchFields, shouldShowAdvanced, splitIndex])

  const advancedFields = useMemo(() => {
    if (!shouldShowAdvanced) {
      return []
    }
    return options.searchFields.slice(splitIndex)
  }, [options.searchFields, shouldShowAdvanced, splitIndex])

  const renderedFields = showActions ? quickFields : options.searchFields

  const onSearchRef = useRef(onSearch)
  const searchDebounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    onSearchRef.current = onSearch
  }, [onSearch])

  const clearSearchDebounceTimer = useCallback(() => {
    if (searchDebounceTimerRef.current) {
      clearTimeout(searchDebounceTimerRef.current)
      searchDebounceTimerRef.current = null
    }
  }, [])

  useEffect(() => {
    return () => {
      clearSearchDebounceTimer()
    }
  }, [clearSearchDebounceTimer])

  const triggerSearch = useCallback((values: Record<string, any>) => {
    onSearchRef.current?.(toFilteredValues(values))
  }, [toFilteredValues])

  const triggerSearchImmediately = useCallback((values: Record<string, any>) => {
    clearSearchDebounceTimer()
    triggerSearch(values)
  }, [clearSearchDebounceTimer, triggerSearch])

  const triggerSearchWithDebounce = useCallback((values: Record<string, any>) => {
    clearSearchDebounceTimer()
    searchDebounceTimerRef.current = setTimeout(() => {
      triggerSearch(values)
      searchDebounceTimerRef.current = null
    }, 300)
  }, [clearSearchDebounceTimer, triggerSearch])

  const emitChange = useCallback((nextValues: Record<string, any>) => {
    onChange?.((pre: any) => ({ ...pre, ...nextValues }))
  }, [onChange])

  const handleInputChange = useCallback((key: string, value: any, searchMode: 'debounce' | 'immediate' = 'immediate') => {
    setFormValues((pre) => {
      const nextValues = {
        ...pre,
        [key]: value,
      }
      emitChange(nextValues)
      if (searchMode === 'debounce') {
        triggerSearchWithDebounce(nextValues)
      } else {
        triggerSearchImmediately(nextValues)
      }
      return nextValues
    })
  }, [emitChange, triggerSearchImmediately, triggerSearchWithDebounce])

  const handleAdvancedInputChange = useCallback((key: string, value: any, _searchMode: 'debounce' | 'immediate' = 'immediate') => {
    setAdvancedDraftValues((pre) => {
      return {
        ...pre,
        [key]: value,
      }
    })
  }, [])

  const handleSearch = useCallback(() => {
    triggerSearchImmediately(formValues)
  }, [formValues, triggerSearchImmediately])

  const handleReset = useCallback(() => {
    setHasStarted(true)
    setIsSpinning(true)

    const resetValues = buildDefaultValues()
    const resetAdvancedValues = buildDefaultValuesByFields(advancedFields)

    setFormValues(resetValues)
    setAdvancedDraftValues(resetAdvancedValues)
    onReset?.()
    emitChange(resetValues)
    triggerSearchImmediately(resetValues)
  }, [advancedFields, buildDefaultValues, buildDefaultValuesByFields, emitChange, onReset, triggerSearchImmediately])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    handleSearch()
  }

  useEffect(() => {
    if (isSpinning && !loading) {
      const timer = setTimeout(() => {
        setIsSpinning(false)
      }, 500)
      return () => clearTimeout(timer)
    }
  }, [loading, isSpinning])

  const handleAdvancedOpenChange = useCallback((open: boolean) => {
    if (open) {
      const draftValues: Record<string, any> = {}
      advancedFields.forEach((field) => {
        const key = String(field.key)
        draftValues[key] = formValues[key]
      })
      setAdvancedDraftValues(draftValues)
    }
    setIsAdvancedOpen(open)
  }, [advancedFields, formValues])

  const handleAdvancedReset = useCallback(() => {
    const resetAdvancedValues = buildDefaultValuesByFields(advancedFields)
    const nextValues = {
      ...formValues,
      ...resetAdvancedValues,
    }

    setAdvancedDraftValues(resetAdvancedValues)
    setFormValues(nextValues)
    emitChange(nextValues)
    triggerSearchImmediately(nextValues)
    setIsAdvancedOpen(false)
  }, [advancedFields, buildDefaultValuesByFields, emitChange, formValues, triggerSearchImmediately])

  const handleApplyAdvanced = useCallback(() => {
    const nextValues = {
      ...formValues,
      ...advancedDraftValues,
    }
    setFormValues(nextValues)
    emitChange(nextValues)
    triggerSearchImmediately(nextValues)
    setIsAdvancedOpen(false)
  }, [advancedDraftValues, emitChange, formValues, triggerSearchImmediately])

  const advancedActiveCount = useMemo(() => {
    return advancedFields.reduce((count, field) => {
      const value = formValues[String(field.key)]
      return isEmptyValue(value) ? count : count + 1
    }, 0)
  }, [advancedFields, formValues, isEmptyValue])

  const getFieldContainerProps = useCallback((field: SearchField) => {
    const fieldWidth = field.itemWidth ?? field.layout?.width
    if (fieldWidth === undefined || fieldWidth === null || fieldWidth === '') {
      return {
        className: 'group w-[200px] min-w-0 shrink-0',
        style: undefined,
      }
    }
    return {
      className: 'group min-w-0 shrink-0',
      style: { width: fieldWidth, minWidth: fieldWidth },
    }
  }, [])

  const orgTreeComponent = (
    field: SearchField,
    values: Record<string, any>,
    onFieldChange: (key: string, value: any, searchMode?: 'debounce' | 'immediate') => void,
    multiple = true,
  ) => {
    const key = String(field.key)
    const value = values[key]
    const selectedData = multiple ? (Array.isArray(value) ? value : []) : (value ? [value] : [])
    const [treeMap, setTreeMap] = useState(new Map<string, any>())
    const findName = (item: any) => {
      return treeMap.get(item)?.name || ''
    }
    const drillingTreeRequest = useMemo(() => {
      return {
        responsePath: 'data',
        params: {},
        httpFn(params: any) {
          return orgOrgTreeGet(params)
        }
      }
    }, [])
    const dirllingTreeComponent = <DrillingTree
      checkStrictly={false}
      multiple={multiple}
      height={220}
      fields={{
        value: 'id',
        label: 'name',
        showValue: 'sourceUserId',
        children: 'children',
        virtualOrg: (item) => item.physical === false ? '[虚] ' : ''
      }}
      cacheKey="cacheOrgTree"

      treeRequest={drillingTreeRequest}
      isOrgFn={() => true}
      selectedData={selectedData} onChange={
        (value) => {
          onFieldChange(key, multiple ? value ?? [] : value ?? undefined)
        }
      }
      mode={3}
      onTreeMapChange={setTreeMap}
    />
    const handleClear = (clearValue?: any) => {
      if (!multiple) {
        onFieldChange(key, undefined)
        return
      }
      if (clearValue === undefined) {
        onFieldChange(key, undefined)
        return
      }
      const result = selectedData.filter((item) => item !== clearValue)
      onFieldChange(key, result.length === 0 ? undefined : result)
    }
    const hasValue = multiple
      ? selectedData.length > 0
      : value !== undefined && value !== null && value !== ''
    return (
      <Popover>
        <div className="relative w-full">
          <PopoverTrigger className={cn(
            "group bg-background/80! border focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-2 data-[state=open]:border-ring data-[state=open]:ring-ring/50 data-[state=open]:ring-2",
            multiple && selectedData.length > 1 ? 'h-auto' : '',
            !multiple && 'h-9'
          )} asChild>
            <Button variant="outline" className="shadow-none border-input w-full justify-between px-3! bg-transparent hover:text-text-primary">
              <div className={cn("flex flex-wrap gap-x-1 gap-y-2 max-h-20 text-left", hasValue && multiple ? "overflow-auto" : "overflow-hidden")}>
                {hasValue && multiple
                  ?
                  selectedData.map((item, index) => {
                    return <div key={index} className="border flex items-center rounded-xl h-6 max-w-full text-text-regular bg-layout mr-1 p-2 text-xs"
                    >
                      <span className="truncate">{findName(item)}</span>
                      <span className="hover:text-primary transition-colors" onClick={(e) => { e.stopPropagation(); handleClear(item) }}>
                        <X className="size-[14px]" size={14}></X>
                      </span>
                    </div>
                  })
                  : hasValue && !multiple ?
                    <span className="text-text-regular block min-w-0 max-w-full truncate">{findName(value)}</span>
                    :
                    <span className="text-muted-foreground block min-w-0 max-w-full truncate">{t('common.pleaseSelectOrgTree')}</span>
                }
              </div>
              <InputClear className="group-hover:opacity-100 opacity-0 z-2" value={multiple ? selectedData.toString() : String(value ?? '')} onClick={(e) => { e.stopPropagation(); handleClear() }}></InputClear>
              <ChevronDown className="text-text-primary/50 h-5 w-5 min-w-5 opacity-80 z-1" />
            </Button>
          </PopoverTrigger>
        </div>
        <PopoverContent className="p-4 w-[auto]" align="start">
          <div className="h-[370px] overflow-auto w-[620px]">
            {dirllingTreeComponent}
          </div>
        </PopoverContent>
      </Popover>
    )
  }

  const LabelRender = (field: SearchField) => {
    return (field.showLabel ?? false) ? <Label htmlFor={String(field.key)} className="ml-4 text-sm  font-medium sm:w-17 flex-shrink-0 text-right truncate" style={{ width: labelWidth }}>
      {field.label ? field.label + " : " : ''}
    </Label> : null
  }

  const renderFieldControl = (
    field: SearchField,
    values: Record<string, any>,
    onFieldChange: (key: string, value: any, searchMode?: 'debounce' | 'immediate') => void,
  ) => {
    const key = String(field.key)
    const value = values[key]
    let renderTypeNode: ReactNode = null

    switch (field.type) {
      case "input":
        renderTypeNode = <>
          <Input
            close
            id={key}
            placeholder={field.placeholder || `${t("common.pleaseInput")}${field.label || ''}`}
            value={value || ""}
            onChange={(e) => onFieldChange(key, e.target.value, 'debounce')}
          />
        </>
        break
      case "searchInput":
        renderTypeNode = <>
          <SearchInput
            id={key}
            placeholder={field.placeholder || `${t("common.pleaseInput")}${field.label || ''}`}
            value={value || ""}
            onChange={(e) => onFieldChange(key, e.target.value, 'debounce')}
            className="w-full truncate [text-overflow:ellipsis] [&::placeholder]:whitespace-nowrap [&::placeholder]:overflow-hidden [&::placeholder]:text-ellipsis"
          />
        </>
        break
      case "select":
        renderTypeNode = <SelectComp
          value={value ?? ""}
          placeholder={field.placeholder || `${t("common.pleaseSelect")}${field.label || ''}`}
          close={field.allowClear !== false}
          onValueChange={(val) => onFieldChange(key, val)}
        >
          {Boolean(field.options?.length) && field.options?.map((option, index) => (
            <SelectItem key={index} value={String(option.value)}>
              {option.label}
            </SelectItem>
          ))}
        </SelectComp>
        break
      case "multiSelect": {
        const selectedValues = Array.isArray(value) ? value : []
        renderTypeNode = <MultiSelect value={selectedValues} placeholder={field.placeholder || `${t('common.pleaseSelect')}${field.label || ''}`}
          inputPlaceholder={field.inputPlaceholder}
          options={field.options as any[]} onValueChange={(val) => { onFieldChange(key, val) }}></MultiSelect>
        break
      }
      case "dateRange": {
        const resolvedShowTime = field.showTime ?? (field.withTime ? true : false)
        renderTypeNode = <DateRangePicker
          className="w-full"
          popoverContentClassName="rounded-md shadow-dropdown-content overflow-hidden"
          locale={datePickerLocale}
          showTime={resolvedShowTime}
          format={field.format}
          valueFormat={field.valueFormat}
          value={Array.isArray(value) && value.length === 2 ? [String(value[0]), String(value[1])] : []}
          placeholder={[
            resolvedShowTime ? t('common.startTime') : t('startDate'),
            resolvedShowTime ? t('common.endTime') : t('common.endDate'),
          ]}
          onValueChange={(nextValue) => {
            onFieldChange(key, nextValue)
          }}
        ></DateRangePicker>
        break
      }
      case 'orgTree':
        renderTypeNode = orgTreeComponent(field, values, onFieldChange, false)
        break
      case 'multiOrgTree':
        renderTypeNode = orgTreeComponent(field, values, onFieldChange, true)
        break
      case "tree":
        renderTypeNode = <SearchTreeField field={field} value={value} onChange={(nextValue) => onFieldChange(key, nextValue)} />
        break
      case 'slot':
        renderTypeNode = field.render
          ? field.render({
            field,
            value,
            onChange: (nextValue, searchMode = 'immediate') => {
              onFieldChange(key, nextValue, searchMode)
            },
          })
          : null
        break
      default:
        renderTypeNode = null
    }
    return renderTypeNode
  }

  const fieldRender = (
    field: SearchField,
    values: Record<string, any>,
    onFieldChange: (key: string, value: any, searchMode?: 'debounce' | 'immediate') => void,
  ) => {
    return <div key={String(field.key)} className="flex items-center gap-2 w-full">
      {LabelRender(field)}
      <div className="relative flex-1 min-w-0">
        {renderFieldControl(field, values, onFieldChange)}
      </div>
    </div>
  }

  return (
    <form onSubmit={handleSubmit} className={cn("flex-shrink-0 py-4", className)}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        {renderedFields.map((field) => {
          const { className: fieldClassName, style } = getFieldContainerProps(field)
          return <div className={fieldClassName} key={String(field.key)} style={style}>
            {fieldRender(field, formValues, handleInputChange)}
          </div>
        })}
        {showActions ? (
          <div className="flex items-center gap-3">
            {advancedFields.length > 0 ? (
              <Popover open={isAdvancedOpen} onOpenChange={handleAdvancedOpenChange}>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className={cn(
                      "h-8 px-4 shadow-none border-[#f2f3f5] rounded-sm",
                      "dark:text-text-regular hover:bg-[#f2f3f5]",
                      "bg-[#f2f3f5] text-[#1d2129]",
                      (isAdvancedOpen || advancedActiveCount > 0) && "bg-[#e8effd] text-primary hover:bg-[#dbe8ff]"
                    )}
                  >
                    <FunnelIcon />
                    <span>{t('common.moreFilter')}</span>
                    {advancedActiveCount > 0 ? (
                      <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary/10 px-1 text-[14px] text-primary">
                        {advancedActiveCount}
                      </span>
                    ) : null}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[450px] max-w-[calc(100vw-200px)] rounded-sm border border-[#e1e3ef] dark:border-b1 bg-background p-4 shadow-[0_4px_16px_rgba(0,0,0,0.1)]" align="end">
                  <div className="flex items-center gap-2 text-[14px] font-medium text-[#22262b] dark:text-text-primary">
                    <FunnelIcon className="size-4 text-primary" weight="duotone" />
                    <span>{t('common.moreFilter')}</span>
                  </div>
                  <div className="mt-4 flex flex-col gap-3">
                    {advancedFields.map((field) => {
                      const key = String(field.key)
                      return <div key={key} className="flex items-center gap-2">
                        <div className="w-[90px] shrink-0 truncate text-right text-[14px] text-[#22262b] dark:text-text-primary">
                          {field.label ? `${field.label}：` : ''}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="relative flex-1">
                            {renderFieldControl(field, advancedDraftValues, handleAdvancedInputChange)}
                          </div>
                        </div>
                      </div>
                    })}
                  </div>
                  <div className="mt-4 flex items-center gap-3 border-t border-[#f2f3f5] dark:border-t-b1 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleAdvancedReset}
                      className="h-8 flex-1 rounded-sm border-[#e1e3ef] bg-white text-[#22262b] hover:bg-[#f6f8fa] dark:text-text-primary"
                    >
                      {t('common.reset')}
                    </Button>
                    <Button
                      type="button"
                      onClick={handleApplyAdvanced}
                      className="h-8 flex-1 rounded-sm bg-primary text-white hover:bg-primary/90"
                    >
                      {t('common.confirm')}
                    </Button>
                  </div>
                </PopoverContent>
              </Popover>
            ) : null}
            <Button
              type="button"
              variant="outline"
              onClick={loading || isSpinning ? () => { } : handleReset}
              className="h-8 w-8 border-[#E1E3EF] bg-[#F6F8FA] p-0 box-border"
            >
              <ArrowClockwiseIcon></ArrowClockwiseIcon>
            </Button>
          </div>
        ) : null}
      </div>
    </form>
  )
}
