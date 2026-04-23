import { Badge, Label, QuestionTooltip } from '@gce/ui'
import { isVarInFlow } from '@/lib/flowUtils'
import { ChevronDown, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import useFlowStore from '../../flowStore'
import SelectVar from './SelectVar'
import type {
  NodeParamWithValue,
  ValidateRegistrar,
  VarLabelMap,
  VarValidateRegistrar,
} from './types'

type VarNode = { id: string; name: string }
type VarOption = { value: string; label: string }

type VarSelectListParam = NodeParamWithValue<string[]> & {
  varZh?: VarLabelMap
}

type VarSelectListItemProps = {
  nodeId: string
  data: VarSelectListParam
  onChange: (value: string[]) => void
  onValidate: ValidateRegistrar
  onVarEvent?: VarValidateRegistrar
}

export default function VarSelectListItem({
  nodeId,
  data,
  onChange,
  onValidate,
  onVarEvent,
}: VarSelectListItemProps) {
  const { t } = useTranslation('flow')
  const { flow } = useFlowStore()
  const [value, setValue] = useState<string[]>(data.value || [])
  const [error, setError] = useState(false)
  const [errorKeys, setErrorKeys] = useState<string[]>([])

  const updateValue = (nextValue: string[]) => {
    setValue(nextValue)
    onChange(nextValue)
  }

  const handleSelect = (item: VarNode, variable: VarOption) => {
    const key = `${item.id}.${variable.value}`
    const label = `${item.name}/${variable.label}`

    if (data.varZh) {
      data.varZh[key] = label
    } else {
      data.varZh = {
        [key]: label,
      }
    }

    updateValue([key])
    setError(false)
  }

  const handleDelete = (key: string) => {
    updateValue(value.filter((item) => item !== key))
  }

  useEffect(() => {
    if (!data.required) return

    onValidate(() => {
      if (data.value?.length) {
        setError(false)
        return false
      }

      setError(true)
      return `${data.label ?? data.key}${t('required')}`
    })

    return () => onValidate(() => false)
  }, [data.key, data.label, data.required, data.value, onValidate, t])

  useEffect(() => {
    if (!onVarEvent) return

    const validateVarAvailable = async () => {
      const flowNodes = (flow?.nodes ?? []) as Parameters<typeof isVarInFlow>[1]
      const invalidKeys = value.filter((key) =>
        Boolean(isVarInFlow(nodeId, flowNodes, key, data.varZh?.[key]))
      )
      setErrorKeys(invalidKeys)

      if (!invalidKeys.length) {
        setError(false)
        return false
      }

      setError(true)
      return invalidKeys.map((key) =>
        isVarInFlow(nodeId, flowNodes, key, data.varZh?.[key])
      )
    }

    onVarEvent(validateVarAvailable)
    return () => onVarEvent(() => false)
  }, [data, flow?.nodes, nodeId, onVarEvent, value])

  return (
    <div className='node-item mb-4' data-key={data.key}>
      <div className='flex justify-between items-center'>
        <Label className='flex items-center atai-label'>
          {data.required && <span className='text-red-500'>*</span>}
          {data.label}
          {data.help && <QuestionTooltip content={data.help} />}
        </Label>
      </div>

      <SelectVar nodeId={nodeId} itemKey={data.key} onSelect={handleSelect}>
        <div
          className={`${error ? 'border-red-500' : 'border-input'} no-drag nowheel mt-2 group flex min-h-8 w-full items-start justify-between rounded-sm border bg-search-input px-3 py-1 text-sm shadow-sm`}
        >
          <div className='flex min-w-0 flex-1 flex-wrap'>
            {value.length ? (
              value.map((item) => (
                <Badge
                  key={item}
                  className={`m-[2px] flex max-w-full items-center gap-1 whitespace-normal break-all bg-primary/20 text-primary hover:bg-primary/15 ${errorKeys.includes(item) ? 'border-red-500 bg-red-100 text-red-700' : ''}`}
                >
                  {data.varZh?.[item] ?? item}
                  <button
                    type='button'
                    className='inline-flex items-center justify-center'
                    onPointerDownCapture={(event) => {
                      event.preventDefault()
                      event.stopPropagation()
                    }}
                    onClick={(event) => {
                      event.preventDefault()
                      event.stopPropagation()
                      handleDelete(item)
                    }}
                  >
                    <X className='h-3 w-3 min-w-3' />
                  </button>
                </Badge>
              ))
            ) : (
              <span className='mt-0.5 text-gray-400'>{data.placeholder}</span>
            )}
          </div>
          <ChevronDown className='h-5 w-5 min-w-5 opacity-80 group-data-[state=open]:rotate-180' />
        </div>
      </SelectVar>
    </div>
  )
}
