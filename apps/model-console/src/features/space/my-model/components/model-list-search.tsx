import type { ChangeEvent } from 'react'
import { useEffect, useState } from 'react'
import type { DictDataSimpleListVO } from '@/servers'
import { modelPageGeneralGet } from '@/servers'
import { useTranslation } from 'react-i18next'
import SelectComp from '@/components/select/select'
import SearchForm, {
  type TableFormSearchConfig,
} from '@/components/table/table-form-search'
import type { ModelBaseOption, ModelListSearchParamsBase } from './types'

const appendOptionIfMissing = (
  options: ModelBaseOption[],
  currentOption?: ModelBaseOption
) => {
  if (!currentOption?.value) {
    return options
  }

  if (options.some((item) => item.value === currentOption.value)) {
    return options
  }

  return [currentOption, ...options]
}

type Props = {
  spaceId: string
  initialName?: string
  modelStatusOptions?: DictDataSimpleListVO[]
  onChange?: (...args: any[]) => void
  onSearch?: (...args: any[]) => void
  onReset?: () => void
}

export default function ModelListSearch({
  spaceId,
  initialName,
  modelStatusOptions = [],
  onChange,
  onSearch,
  onReset,
}: Props) {
  const { t } = useTranslation()
  const baseModelPageSize = 30
  const [baseModelValue, setBaseModelValue] = useState('')
  const [baseModelOptions, setBaseModelOptions] = useState<ModelBaseOption[]>(
    []
  )

  useEffect(() => {
    setBaseModelValue('')
    getBaseModelOptions()
  }, [spaceId])

  const getBaseModelOptions = async (keyword = '') => {
    const { error, data } = await modelPageGeneralGet({
      spaceId,
      name: keyword || undefined,
      current: 1,
      size: baseModelPageSize,
    })

    if (!error) {
      const nextOptions = (data?.content || []).map((item) => ({
          label: item.name || '',
          value: item.id || '',
        }))
      const currentOption = baseModelOptions.find(
        (item) => item.value === baseModelValue
      )

      setBaseModelOptions(appendOptionIfMissing(nextOptions, currentOption))
    }
  }

  const handleBaseModelSearch = (keyword: string) => {
    getBaseModelOptions(keyword)
  }

  const handleBaseModelChange = (value: string) => {
    setBaseModelValue(value)
    onChange?.((pre: ModelListSearchParamsBase) => ({
      ...pre,
      baseModelId: value || undefined,
    }))
  }

  const handleReset = () => {
    setBaseModelValue('')
    getBaseModelOptions()
    onReset?.()
  }

  const searchOptions: TableFormSearchConfig<ModelListSearchParamsBase> = {
    searchFields: [
      {
        label: t('page.myModel.search.modelName'),
        key: 'name',
        type: 'input',
        defaultValue: initialName || '',
      },
      {
        label: t('page.myModel.search.status'),
        key: 'status',
        type: 'select',
        options: modelStatusOptions.map((item) => ({
          label: item.label || '',
          value: item.value || '',
        })),
      },
      {
        label: t('page.myModel.search.baseModel'),
        key: 'baseModelId',
        type: 'slot',
        render: () => {
          return (
            <div className='w-full'>
              <SelectComp
                close
                showSearch
                value={baseModelValue}
                options={baseModelOptions}
                placeholder={ t('common.pleaseSelect')+t('page.myModel.search.baseModel')}
                inputPlaceholder={t('common.pleaseInput')}
                onInputChange={(e: ChangeEvent<HTMLInputElement>) => {
                  handleBaseModelSearch(e.target.value)
                }}
                onValueChange={(value) => {
                  handleBaseModelChange(value)
                }}
              ></SelectComp>
            </div>
          )
        },
      },
    ],
  }

  return (
    <SearchForm
      options={searchOptions}
      onChange={onChange}
      onSearch={onSearch}
      onReset={handleReset}
    ></SearchForm>
  )
}
