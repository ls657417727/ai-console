import React, { useEffect, useMemo, useState } from 'react'
import {
  Input,
  Label,
  QuestionTooltip,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@gce/ui'
import { ChevronDown } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { isVarInFlow } from '@/lib/flowUtils'
import useFlowStore from '../../flowStore'
import SelectVar from './SelectVar'
import type {
  NodeParamWithValue,
  ValidateRegistrar,
  VarLabelMap,
  VarValidateRegistrar,
} from './types'

type FileInputLiteralValue = {
  type: 'value'
  value: string
}

type FileInputValue = string | FileInputLiteralValue

type FileInputParam = NodeParamWithValue<FileInputValue> & {
  varZh?: VarLabelMap
}

type FileInputItemProps = {
  nodeId: string
  data: FileInputParam
  onChange: (value: FileInputValue) => void
  onValidate: ValidateRegistrar
  onVarEvent?: VarValidateRegistrar
}

type VarNode = {
  id: string
  name: string
}

type VarOption = {
  value: string
  label: string
}

const isLiteralValue = (value: unknown): value is FileInputLiteralValue => {
  if (!value || typeof value !== 'object') return false
  const payload = value as { type?: unknown; value?: unknown }
  return payload.type === 'value' && typeof payload.value === 'string'
}

export default function FileInputItem({
  nodeId,
  data,
  onChange,
  onValidate,
  onVarEvent,
}: FileInputItemProps) {
  const { t } = useTranslation('flow')
  const { flow } = useFlowStore()
  const [error, setError] = useState(false)

  const currentMode = useMemo<'ref' | 'value'>(
    () => (isLiteralValue(data.value) ? 'value' : 'ref'),
    [data.value]
  )

  const [mode, setMode] = useState<'ref' | 'value'>(currentMode)
  const [referenceValue, setReferenceValue] = useState<string>(
    typeof data.value === 'string' ? data.value : ''
  )
  const [literalValue, setLiteralValue] = useState<string>(
    isLiteralValue(data.value) ? data.value.value : ''
  )

  useEffect(() => {
    setMode(currentMode)
    setReferenceValue(typeof data.value === 'string' ? data.value : '')
    setLiteralValue(isLiteralValue(data.value) ? data.value.value : '')
  }, [currentMode, data.value])

  const updateValue = (nextValue: FileInputValue) => {
    setError(false)
    onChange(nextValue)
  }

  const handleModeChange = (nextMode: 'ref' | 'value') => {
    setMode(nextMode)
    if (nextMode === 'ref') {
      updateValue(referenceValue)
      return
    }
    updateValue({
      type: 'value',
      value: literalValue,
    })
  }

  const handleVarSelect = (item: VarNode, variable: VarOption) => {
    const nextValue = `${item.id}.${variable.value}`
    const nextLabel = `${item.name}/${variable.label}`
    if (data.varZh) {
      data.varZh[nextValue] = nextLabel
    } else {
      data.varZh = {
        [nextValue]: nextLabel,
      }
    }
    setReferenceValue(nextValue)
    updateValue(nextValue)
  }

  const handleLiteralChange = (nextLiteralValue: string) => {
    setLiteralValue(nextLiteralValue)
    updateValue({
      type: 'value',
      value: nextLiteralValue,
    })
  }

  useEffect(() => {
    if (!data.required) return

    onValidate(() => {
      const currentValue =
        mode === 'ref' ? referenceValue.trim() : literalValue.trim()
      if (currentValue) {
        setError(false)
        return false
      }
      setError(true)
      return `${data.label ?? data.key}${t('required')}`
    })

    return () => onValidate(() => false)
  }, [
    data.key,
    data.label,
    data.required,
    literalValue,
    mode,
    onValidate,
    referenceValue,
    t,
  ])

  useEffect(() => {
    if (!onVarEvent) return

    const validateVarAvailable = async () => {
      if (mode !== 'ref' || !referenceValue) {
        if (!literalValue.trim()) {
          return false
        }
        return false
      }

      const flowNodes = (flow?.nodes ?? []) as Parameters<typeof isVarInFlow>[1]
      const message = isVarInFlow(
        nodeId,
        flowNodes,
        referenceValue,
        data.varZh?.[referenceValue]
      )
      setError(Boolean(message))
      return message
    }

    onVarEvent(validateVarAvailable)
    return () => onVarEvent(() => false)
  }, [
    data,
    flow?.nodes,
    literalValue,
    mode,
    nodeId,
    onVarEvent,
    referenceValue,
  ])

  return (
    <div className='node-item mb-4' data-key={data.key}>
      <div className='flex items-center justify-between gap-3'>
        <Label className='atai-label flex items-center'>
          {data.required && <span className='text-red-500'>*</span>}
          {data.label}
          {data.help && <QuestionTooltip content={data.help} />}
        </Label>
        <Select
          value={mode}
          onValueChange={(nextMode) =>
            handleModeChange(nextMode as 'ref' | 'value')
          }
        >
          <SelectTrigger className='h-8 w-[132px]'>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='ref'>{t('reference')}</SelectItem>
            <SelectItem value='value'>{t('input')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {mode === 'ref' ? (
        <SelectVar
          nodeId={nodeId}
          itemKey={data.key}
          onSelect={handleVarSelect}
        >
          <div
            className={`${error ? 'border-red-500' : 'border-input'} no-drag nowheel group bg-search-input mt-2 flex h-8 w-full items-center justify-between rounded-sm border px-3 py-1 text-sm shadow-sm`}
          >
            <div className='flex min-w-0 flex-1 flex-wrap'>
              {referenceValue ? (
                (data.varZh?.[referenceValue] ?? referenceValue)
              ) : (
                <span className='text-gray-400'>{data.placeholder}</span>
              )}
            </div>
            <ChevronDown className='h-5 w-5 min-w-5 opacity-80 group-data-[state=open]:rotate-180' />
          </div>
        </SelectVar>
      ) : (
        <Input
          className={`${error ? 'border-red-500' : ''} nodrag mt-2`}
          value={literalValue}
          placeholder={data.placeholder}
          onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
            handleLiteralChange(event.target.value)
          }
        />
      )}
    </div>
  )
}
