import { useMemo } from 'react'
import Cascader from "@gce/ui/custom/cascader"
import { useModel } from '@/hooks/use-model'
import { useTranslation } from 'react-i18next'

export type ModelSelectProps = {
  type?: 'assistant' | 'llm'
  modelType?: 'llm' | 'embedding'
  value?: string | number
  onChange?: (payload: { id: string; label: string }) => void
}

export default function ModelSelect({
  type = 'assistant',
  modelType = 'llm',
  value,
  onChange,
}: ModelSelectProps) {
  const { t } = useTranslation('flow')
  const { llmOptions, embeddings, isLoading } = useModel(type === 'assistant' ? type : 'llm')

  const options = modelType === 'llm' ? llmOptions : embeddings
  console.log('options', options)
  const defaultValue = useMemo(() => {
    if (!value || options.length === 0) return []
    const normalizedValue = String(value)
    for (const option of options) {
      const model = option.children?.find((item) => String(item.value) === normalizedValue)
      if (model) {
        return [
          { value: option.value, label: option.label },
          { value: model.value, label: model.label },
        ]
      }
    }
    return []
  }, [value, options])

  if (isLoading) return null

  return (
    <Cascader
      selectPlaceholder={t('selectModel')}
      defaultValue={defaultValue}
      options={options}
      onChange={(_vals: string[], selectedOptions: Array<{ value: string; label: string }>) => {
        const selected = selectedOptions[selectedOptions.length - 1]
        if (!selected) return
        onChange?.({ id: selected.value, label: selected.label })
      }}
    />
  )
}
