import type { ChangeEvent } from 'react'
import { useEffect, useState } from 'react'
import type { DictDataSimpleListVO } from '@/servers'
import { modelPageGeneralGet } from '@/servers'
import { useTranslation } from 'react-i18next'
import SelectComp from '@/components/select/select'
import SearchForm, {
  type TableFormSearchConfig,
} from '@/components/table/table-form-search'
import type { DistillationTaskSearchParams, ModelOption } from './types'
import { appendOptionIfMissing } from '../utils'

type Props = {
  spaceId: string
  taskStatusOptions?: DictDataSimpleListVO[]
  onChange?: (...args: any[]) => void
  onSearch?: (...args: any[]) => void
  onReset?: () => void
}

export default function DistillationTaskSearch({
  spaceId,
  taskStatusOptions = [],
  onChange,
  onSearch,
  onReset,
}: Props) {
  const { t } = useTranslation()
  const modelPageSize = 30
  const [teacherModelValue, setTeacherModelValue] = useState('')
  const [studentModelValue, setStudentModelValue] = useState('')
  const [teacherModelOptions, setTeacherModelOptions] = useState<ModelOption[]>(
    []
  )
  const [studentModelOptions, setStudentModelOptions] = useState<ModelOption[]>(
    []
  )

  useEffect(() => {
    setTeacherModelValue('')
    setStudentModelValue('')
    getTeacherModelOptions()
    getStudentModelOptions()
  }, [spaceId])

  const getModelOptions = async (
    keyword = '',
    selectedValue: string,
    currentOptions: ModelOption[],
    setOptions: (options: ModelOption[]) => void
  ) => {
    const { error, data } = await modelPageGeneralGet({
      spaceId,
      name: keyword || undefined,
      current: 1,
      size: modelPageSize,
    })

    if (!error) {
      const nextOptions = (data?.content || []).map((item) => ({
        label: item.name || '',
        value: item.id || '',
      }))
      const currentOption = currentOptions.find(
        (item) => item.value === selectedValue
      )

      setOptions(appendOptionIfMissing(nextOptions, currentOption))
    }
  }

  const getTeacherModelOptions = async (keyword = '') => {
    getModelOptions(
      keyword,
      teacherModelValue,
      teacherModelOptions,
      setTeacherModelOptions
    )
  }

  const getStudentModelOptions = async (keyword = '') => {
    getModelOptions(
      keyword,
      studentModelValue,
      studentModelOptions,
      setStudentModelOptions
    )
  }

  const handleModelChange = (
    field: 'teacherModelId' | 'studentModelId',
    value: string
  ) => {
    if (field === 'teacherModelId') {
      setTeacherModelValue(value)
    } else {
      setStudentModelValue(value)
    }

    onChange?.((pre: DistillationTaskSearchParams) => ({
      ...pre,
      [field]: value || undefined,
    }))
  }

  const handleReset = () => {
    setTeacherModelValue('')
    setStudentModelValue('')
    getTeacherModelOptions()
    getStudentModelOptions()
    onReset?.()
  }

  const searchOptions: TableFormSearchConfig<DistillationTaskSearchParams> = {
    searchFields: [
      {
        label: t('page.modelDistillation.search.taskName'),
        key: 'taskName',
        type: 'input',
      },
      {
        label: t('page.modelDistillation.search.teacherModel'),
        key: 'teacherModelId',
        type: 'slot',
        render: () => {
          return (
            <div className='w-full'>
              <SelectComp
                close
                showSearch
                value={teacherModelValue}
                options={teacherModelOptions}
                placeholder={
                  t('common.pleaseSelect') +
                  t('page.modelDistillation.search.teacherModel')
                }
                inputPlaceholder={t('common.pleaseInput')}
                onInputChange={(e: ChangeEvent<HTMLInputElement>) => {
                  getTeacherModelOptions(e.target.value)
                }}
                onValueChange={(value) => {
                  handleModelChange('teacherModelId', value)
                }}
              ></SelectComp>
            </div>
          )
        },
      },
      {
        label: t('page.modelDistillation.search.studentModel'),
        key: 'studentModelId',
        type: 'slot',
        render: () => {
          return (
            <div className='w-full'>
              <SelectComp
                close
                showSearch
                value={studentModelValue}
                options={studentModelOptions}
                placeholder={
                  t('common.pleaseSelect') +
                  t('page.modelDistillation.search.studentModel')
                }
                inputPlaceholder={t('common.pleaseInput')}
                onInputChange={(e: ChangeEvent<HTMLInputElement>) => {
                  getStudentModelOptions(e.target.value)
                }}
                onValueChange={(value) => {
                  handleModelChange('studentModelId', value)
                }}
              ></SelectComp>
            </div>
          )
        },
      },
      {
        label: t('page.modelDistillation.search.status'),
        key: 'taskStatus',
        type: 'select',
        options: taskStatusOptions.map((item) => ({
          label: item.label || '',
          value: item.value || '',
        })),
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
