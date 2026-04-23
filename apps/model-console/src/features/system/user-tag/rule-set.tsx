import React, { forwardRef, memo, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useFormContext, useFieldArray, type Control, useWatch, type UseFieldArrayInsert, type UseFieldArrayRemove } from 'react-hook-form'
import { Plus, Trash2, FolderPlus, ChevronDown } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Input,
  Button,
  cn,
} from '@gce/ui'
import InputClear from '@gce/ui/custom/input-clear'
import DrillingTree from '@/components/drilling-tree'
import SelectMulti from '@/components/select/multi-select'
import DialogComp from '@/components/common/dialog'
import { useDict } from '@/hooks/use-dict'
import { orgOrgTreeGet, type UserTagFieldInfoDTO, type UserTagCreateReqDTO } from '@/servers'

interface RuleSetProps {
  fieldList: UserTagFieldInfoDTO[]
  name?: string
  value?: any
  onChange?: (val: any) => void // 对应 field.onChange
  onBlur?: () => void   // 对应 field.onBlur
  disabled?: boolean // 只读时不允许编辑或新增
  ref?: React.Ref<any>  // 显式添加 ref
}

const GROUP_OP_AND = 12
const GROUP_OP_OR = 11

const splitMultiValue = (value?: string) =>
  (value ?? '')
    .split(/[,，\n]+/)
    .map((item) => item.trim())
    .filter(Boolean)

const joinMultiValue = (values?: Array<string | number>) =>
  values && values.length > 0 ? values.map((item) => String(item)).join(',') : ''

/**
 * 递归组组件
 */
const RuleGroup = ({
  control,
  nestPath,
  isRoot = false,
  fieldList = [],
  onRemoveSelf,
  disabled = false,
  length
}: {
  control: Control<UserTagCreateReqDTO>
  nestPath: string
  isRoot?: boolean
  fieldList: UserTagFieldInfoDTO[]
  onRemoveSelf?: () => void
  disabled?: boolean
  length?: number
}) => {
  const { t } = useTranslation()
  // 根据是否是根节点确定 fieldArray 的路径
  // 如果 isRoot 为 true，nestPath 就是 "rule"
  const { fields, append, insert, remove } = useFieldArray({
    control,
    name: nestPath as any
  })

  const getDefaultRule = () => {
    const firstField = fieldList[0]
    return {
      attribute: firstField?.fieldCode || '',
      // 同时也默认赋值第一个操作符
      expression: firstField?.supportOperateTypes?.[0]?.operateType ?? undefined,
      inputType: firstField?.supportOperateTypes?.[0]?.inputType ?? undefined,
      value: '',
      rules: undefined
    }
  }

  const getGroupRule = () => {
    return {
      groupOperation: GROUP_OP_AND,
      rules: [getDefaultRule()]
    }
  }

  const getChildGroupRule = () => {
    return {
      groupOperation: GROUP_OP_AND,
      rules: [getGroupRule()]
    }
  }

  // 递归删除逻辑
  useEffect(() => {
    // 只有非根节点、且数组被删光时，才通知父级把自己移除
    if (!isRoot && fields.length === 0 && onRemoveSelf) {
      onRemoveSelf()
    }
  }, [fields.length, isRoot, onRemoveSelf])
  return (
    <div className={cn(
      "flex flex-col w-full gap-4",
      !isRoot && "relative py-2",
      !isRoot && length && length > 1 && "ml-4",
    )}>
      {fields.map((field, index) => (
        <RuleRow
          key={field.id}
          control={control}
          fieldList={fieldList}
          field={field}
          index={index}
          nestPath={nestPath}
          insert={insert}
          remove={remove}
          getChildGroupRule={getChildGroupRule}
          getGroupRule={getGroupRule}
          disabled={disabled}
          length={fields.length}
        />
      ))}

      {fields.length === 0 && isRoot && !disabled && (
        <Button
          type="button" variant="outline" size="sm" className="w-32 border-dashed"
          onClick={() => append(getGroupRule())}
        >
          <Plus className="w-4 h-4 mr-1" /> {t('userTag.rule.addRule')}
        </Button>
      )}
    </div>
  )
}

const RuleRow = ({
  control,
  fieldList,
  field,
  index,
  nestPath,
  insert,
  remove,
  getChildGroupRule,
  getGroupRule,
  disabled = false,
  length
}: {
  control: Control<UserTagCreateReqDTO>
  fieldList: UserTagFieldInfoDTO[]
  field: any
  index: number
  nestPath: string
  insert: UseFieldArrayInsert<UserTagCreateReqDTO, any>
  remove: UseFieldArrayRemove
  getChildGroupRule: () => any
  getGroupRule: () => any
  disabled?: boolean
  length: number
}) => {
  const { t } = useTranslation()
  const { setValue } = useFormContext()
  const currentPath = `${nestPath}.${index}`
  console.log('currentPath', currentPath)
  const linkOperationPath = (index > 0 ? `${nestPath}.${index - 1}.groupOperation` : `${currentPath}.groupOperation`) as any
  const linkOperation = useWatch({ control, name: linkOperationPath }) || GROUP_OP_AND
  const isSubGroup = Array.isArray(field?.rules)

  return (
    <div className="flex items-center group relative">
      {/* 且/或 切换 (在第二项及以后显示) */}
      {index > 0 && (
        <div
          className={cn(
            "absolute -left-[5px] top-[-18px] z-10 text-text-primary text-sm px-1.5 py-0.5 rounded",
            !disabled && "cursor-pointer"
          )}
        >
          <div
                onClick={() => !disabled && setValue(linkOperationPath, linkOperation === GROUP_OP_AND ? GROUP_OP_OR : GROUP_OP_AND)}
              >{linkOperation === GROUP_OP_AND ? t('userTag.rule.and') : t('userTag.rule.or')}</div>
          <div className='w-[1px] h-[20px] absolute right-[12px] bg-foreground'></div>
          <div className='w-[1px] h-[20px] absolute top-[-16px] right-[12px] bg-foreground'></div>
          <div className='w-[30px] h-[1px] absolute top-[-16px] right-[-18px] bg-foreground'></div>
          <div className='w-[30px] h-[1px] absolute bottom-[-18px] right-[-18px] bg-foreground'></div>
        </div>
      )}

      <div className="flex-1 flex gap-2 items-center">
        {isSubGroup ? (
          <div className={cn("flex-1 rounded-lg border-slate-300", length > 1 && 'pl-8', isSubGroup && field?.rules?.[0]?.rules && "border border-dashed ml-12 pl-0 pr-10")}>
            <RuleGroup
              control={control}
              nestPath={`${currentPath}.rules`}
              fieldList={fieldList}
              disabled={disabled}
              onRemoveSelf={() => remove(index)}
              length={length}
            />
          </div>
        ) : (
          <RuleItem control={control} path={currentPath} fieldList={fieldList} disabled={disabled} />
        )}

        {/* 操作按钮 */}
        {
          isSubGroup && !disabled && <div className="flex gap-1 items-center opacity-100 transition-opacity ml-4">
            <Button type="button" variant="ghost" size="icon" className="h-7 w-7"
              onClick={() => insert(index + 1, getGroupRule())}>
              <Plus className="h-4 w-4" />
            </Button>
            <Button type="button" variant="ghost" size="icon" className="h-7 w-7"
              onClick={() => insert(index + 1, getChildGroupRule())}>
              <FolderPlus className="h-4 w-4" />
            </Button>
            <Button type="button" variant="ghost" size="icon" className="h-7 w-7 text-destructive"
              onClick={() => remove(index)}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        }
      </div>
    </div>
  )
}

const RuleItem = memo(({ path, fieldList, control, disabled = false }: { path: string, fieldList: UserTagFieldInfoDTO[], control: any, disabled?: boolean }) => {
  const { t } = useTranslation()
  const { setValue, formState: { errors } } = useFormContext()

  const getError = (fieldName: string) => {
    const pathArr = `${path}.${fieldName}`.split('.')
    return pathArr.reduce((obj, key) => obj?.[key], errors as any)
  }

  const attrError = getError('attribute')
  const expError = getError('expression')
  const valueError = getError('value')

  const currentAttr = useWatch({ control, name: `${path}.attribute` })
  const currentExp = useWatch({ control, name: `${path}.expression` })
  const currentFieldObj = useMemo(
    () => fieldList.find(item => item.fieldCode === currentAttr),
    [fieldList, currentAttr]
  )
  const currentOperate = useMemo(
    () => currentFieldObj?.supportOperateTypes?.find(item => item.operateType === currentExp),
    [currentFieldObj, currentExp]
  )
  const currentValue = useWatch({ control, name: `${path}.value` })
  const dictKey = currentFieldObj?.dictKey ?? ''
  const { data: dictOptions } = useDict(dictKey)
  const selectOptions = useMemo(
    () => (dictOptions ?? []).map((item) => ({ label: item.label, value: String(item.value) })),
    [dictOptions]
  )
  const [treeOpen, setTreeOpen] = useState(false)
  const [pendingTreeValues, setPendingTreeValues] = useState<string[]>([])
  const [treeMap, setTreeMap] = useState<Map<string, any>>(new Map())
  const drillingTreeRequest = useMemo(() => ({
    responsePath: 'data',
    params: {},
    httpFn: (params: any) => orgOrgTreeGet(params)
  }), [])

  const updateValue = (val: any) => {
    setValue(`${path}.value`, val, { shouldValidate: true, shouldDirty: true })
  }

  // 处理属性变更的逻辑
  const handleAttributeChange = (val: string) => {
    if (disabled) return
    // 1. 设置当前属性值
    setValue(`${path}.attribute`, val, { shouldValidate: true })

    // // 2. 找到对应的数据对象
    const fieldObj = fieldList.find(item => item.fieldCode === val)
    // 3. 如果存在操作符列表，默认选中第一项
    if (fieldObj?.supportOperateTypes && fieldObj?.supportOperateTypes.length > 0) {
      const defaultOp = fieldObj?.supportOperateTypes?.[0]
      setValue(`${path}.expression`, defaultOp?.operateType, { shouldValidate: true })
      setValue(`${path}.inputType` as any, defaultOp?.inputType)
    } else {
      // 如果没有操作符，清空表达式
      setValue(`${path}.expression`, undefined, { shouldValidate: true })
      setValue(`${path}.inputType` as any, undefined)
    }
    // 切换字段时清空值
    updateValue('')
  }

  useEffect(() => {
    if (currentOperate?.inputType !== undefined) {
      setValue(`${path}.inputType` as any, currentOperate.inputType)
    }
  }, [currentOperate?.inputType, path, setValue])
  useEffect(() => {
    if (!treeOpen) {
      setPendingTreeValues(splitMultiValue(String(currentValue ?? '')))
    }
  }, [currentValue, treeOpen])

  const renderValueInput = () => {
    const inputType = currentOperate?.inputType

    if (inputType === 1) {
      return (
        <Select
          value={String(currentValue ?? '')}
          onValueChange={(val) => updateValue(val)}
          disabled={!currentAttr || disabled}
        >
          <SelectTrigger className="w-[200px] h-9">
            <SelectValue placeholder={t('userTag.rule.selectPlaceholder')} />
          </SelectTrigger>
          <SelectContent>
            {selectOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )
    }

    if (inputType === 2) {
      const values = splitMultiValue(String(currentValue ?? ''))
      return (
        <div className="w-[200px]">
          <SelectMulti
            value={values}
            options={selectOptions}
            placeholder={t('userTag.rule.selectPlaceholder')}
            close
            disabled={!currentAttr || disabled}
            onValueChange={(vals) => updateValue(joinMultiValue(vals as Array<string | number>))}
          />
        </div>
      )
    }

    if (inputType === 3 || inputType === 4) {
      const multiple = inputType === 4
      const selectedValues = multiple
        ? splitMultiValue(String(currentValue ?? ''))
        : currentValue
          ? [String(currentValue)]
          : []
      const selectedNames = selectedValues
        .map((key) => treeMap.get(key)?.name || key)
        .filter(Boolean)
      const showName = multiple
        ? t('userTag.rule.selectedCount', { count: selectedValues.length })
        : (selectedNames[0] ?? '')
      return (
        <>
          <div className="relative w-[200px]">
            <Button
              type='button'
              variant="outline"
              className={cn("w-full justify-between px-3! bg-transparent hover:text-text-primary", selectedValues.length > 1 ? 'h-auto' : 'h-9')}
              disabled={!currentAttr || disabled}
              onClick={() => {
                if (!currentAttr || disabled) return
                setPendingTreeValues(selectedValues)
                setTreeOpen(true)
              }}
            >
              {selectedValues.length > 0 ? (
                <span className="text-text-regular truncate">
                  {showName}
                </span>
              ) : (
                <span className="text-muted-foreground">{t('userTag.rule.selectOrgPlaceholder')}</span>
              )}
              <InputClear
                className="group-hover:opacity-100 opacity-0 z-2"
                value={selectedValues.join(',')}
                onClick={(e) => {
                  e.stopPropagation()
                  if (!currentAttr || disabled) return
                  updateValue('')
                  if (treeOpen) {
                    setPendingTreeValues([])
                  }
                }}
              />
              <ChevronDown className="text-text-primary/50 h-5 w-5 min-w-5 opacity-80 z-1" />
            </Button>
          </div>
          <DialogComp
            className="w-[820px]"
            title={t('userTag.rule.selectOrgTitle')}
            open={treeOpen}
            setOpen={(open) => {
              setTreeOpen(open)
              if (!open) {
                setPendingTreeValues(selectedValues)
              }
            }}
            onSubmit={() => {
              updateValue(joinMultiValue(pendingTreeValues))
              setTreeOpen(false)
            }}
          >
            <DrillingTree
              checkStrictly={false}
              multiple={multiple}
              itemSize={50}
              height={300}
              fields={{
                value: 'id',
                label: 'name',
                showValue: 'sourceUserId',
                children: 'children',
                virtualOrg: (item) => item.physical === false ? `${t('components.drillingTree.xu')} ` : ''
              }}
              cacheKey="cacheOrgTree"
              treeRequest={drillingTreeRequest}
              isOrgFn={() => true}
              selectedData={pendingTreeValues}
              onChange={(value) => {
                const nextValues = multiple ? (value ?? []) : value ? [value] : []
                setPendingTreeValues(nextValues.map((item: any) => String(item)))
              }}
              mode={3}
              onTreeMapChange={setTreeMap}
            />
          </DialogComp>
        </>
      )
    }

    if (inputType === 6) {
      return (
        <Input
          type="text"
          className="w-[200px] h-9"
          value={String(currentValue ?? '')}
          onChange={(e) => updateValue(e.target.value)}
          placeholder={t('userTag.rule.multiValuePlaceholder')}
          disabled={!currentAttr || disabled}
        />
      )
    }

    if (inputType === 7) {
      return (
        <Input
          type="number"
          className="w-[200px] h-9"
          value={String(currentValue ?? '')}
          onChange={(e) => updateValue(e.target.value)}
          placeholder={t('userTag.rule.numberPlaceholder')}
          disabled={!currentAttr || disabled}
        />
      )
    }

    return (
      <Input
        type="text"
        className="w-[200px] h-9"
        value={String(currentValue ?? '')}
        onChange={(e) => updateValue(e.target.value)}
        placeholder={t('userTag.rule.inputPlaceholder')}
        disabled={!currentAttr || disabled}
      />
    )
  }

  return (
    <div className="flex flex-1 gap-3 items-center">
      <div className='flex flex-col gap-1 relative'>
        <Select value={currentAttr} onValueChange={handleAttributeChange} disabled={disabled}>
          <SelectTrigger className="w-[200px] h-9">
            <SelectValue placeholder={t('userTag.rule.selectAttribute')} />
          </SelectTrigger>
          <SelectContent>
            {fieldList.map(item => (
              <SelectItem key={item.fieldCode} value={item.fieldCode!}>
                {item.fieldName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {attrError && <span className="absolute bottom-[-16px] text-[12px] text-destructive">{attrError.message}</span>}
      </div>
      <div className='flex flex-col gap-1 relative'>
        <Select
          value={String(currentExp ?? '')}
          onValueChange={(val) => {
            const nextValue = Number(val)
            const nextOperate = currentFieldObj?.supportOperateTypes?.find(item => item.operateType === nextValue)
            setValue(`${path}.expression`, nextValue, { shouldValidate: true })
            setValue(`${path}.inputType` as any, nextOperate?.inputType)
            updateValue('')
          }}
          disabled={!currentAttr || disabled}
        >
          <SelectTrigger className="w-[200px] h-9">
            <SelectValue placeholder={t('userTag.rule.selectExpression')} />
          </SelectTrigger>
          <SelectContent>
            {currentFieldObj?.supportOperateTypes?.map(v => (
              <SelectItem key={v.operateType} value={String(v.operateType ?? '')}>
                {v.operateTypeDesc ?? String(v.operateType ?? '')}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {expError && <span className="absolute bottom-[-16px] text-[12px] text-destructive">{expError.message}</span>}
      </div>
      <div className='flex flex-col gap-1 relative'>
        {renderValueInput()}
        {valueError && <span className="absolute bottom-[-16px] text-[12px] text-destructive">{valueError.message}</span>}
      </div>
    </div>
  )
}, (prev, next) => {
  if (prev.path !== next.path) return false
  if (prev.fieldList === next.fieldList) return true
  if (prev.fieldList.length !== next.fieldList.length) return false

  const isSameOps = (aOps: any[] = [], bOps: any[] = []) =>
    aOps.length === bOps.length && aOps.every((op, idx) => (
      op.operateType === bOps[idx].operateType
      && op.operateTypeDesc === bOps[idx].operateTypeDesc
      && op.inputType === bOps[idx].inputType
      && op.inputTypeDesc === bOps[idx].inputTypeDesc
    ))

  return prev.fieldList.every((item, idx) => {
    const nextItem = next.fieldList[idx]
    return item.fieldCode === nextItem.fieldCode
      && item.fieldName === nextItem.fieldName
      && item.fieldCategory === nextItem.fieldCategory
      && item.dictKey === nextItem.dictKey
      && isSameOps(item.supportOperateTypes || [], nextItem.supportOperateTypes || [])
  })
})

const RuleSet = forwardRef<HTMLInputElement, RuleSetProps>(
  ({ fieldList, name = 'rule', disabled = false, ...fieldProps }, ref) => {
    const { control } = useFormContext<UserTagCreateReqDTO>()
    return (
      <div className="w-full py-4 rounded-md overflow-x-auto">
        <RuleGroup
          control={control}
          nestPath={name}
          isRoot={true}
          fieldList={fieldList}
          disabled={disabled}
        />

        <input
          type="hidden"
          name={name}
          ref={ref}
          onBlur={fieldProps.onBlur}
        />
      </div>
    )
  }
)

RuleSet.displayName = 'RuleSet'

export default RuleSet
