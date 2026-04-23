import { useTranslation } from 'react-i18next'
import SearchForm, { type TableFormSearchConfig } from '@/components/table/table-form-search'

type Props = {
  onChange?: (...args: any[]) => void
  onSearch?: (...args: any[]) => void
  onReset?: () => void
}

export default function FilterBar({ onChange, onSearch, onReset }: Props) {
  const { t } = useTranslation()

  const taskStatusOptions = [
    { label: t('page.space.modelEvaluation.status.draft'), value: '1' },
    { label: t('page.space.modelEvaluation.status.pending'), value: '2' },
    { label: t('page.space.modelEvaluation.status.running'), value: '3' },
    { label: t('page.space.modelEvaluation.status.awaitingManual'), value: '4' },
    { label: t('page.space.modelEvaluation.status.completed'), value: '5' },
    { label: t('page.space.modelEvaluation.status.failed'), value: '6' },
    { label: t('page.space.modelEvaluation.status.canceled'), value: '7' },
  ]

  const searchOptions: TableFormSearchConfig<any> = {
    searchFields: [
      {
        label: t('page.space.modelEvaluation.list.searchTaskName'),
        key: 'taskName',
        type: 'input',
      },
      {
        label: t('page.space.modelEvaluation.list.taskStatusLabel'),
        key: 'taskStatus',
        type: 'select',
        options: taskStatusOptions,
      },
    ]
  }

  return (
    <SearchForm
      options={searchOptions}
      onChange={onChange}
      onSearch={onSearch}
      onReset={onReset}
    />
  )
}
