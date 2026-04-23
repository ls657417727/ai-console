import { Badge, Button, Label, QuestionTooltip } from '@gce/ui'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import DatabaseSelectSheet from '@/features/space/build/assistant/editAssistant/DatabaseSelectSheet'
import type { AssistantDatabaseItem } from '@/features/space/build/assistant/assistant-database'
import {
  createDbGptDatabaseSelectorValue,
  toAssistantDatabaseItems,
  type DbGptDatabaseSelectorValue,
} from '../../db-gpt-database'
import type { NodeParamProps } from './types'

type DatabaseSelectorItemProps = NodeParamProps<DbGptDatabaseSelectorValue>

export default function DatabaseSelectorItem({
  data,
  onChange,
  onValidate,
}: DatabaseSelectorItemProps) {
  const { t } = useTranslation('flow')
  const [error, setError] = useState(false)

  const selectedItems = useMemo<AssistantDatabaseItem[]>(
    () => toAssistantDatabaseItems(data.value),
    [data.value]
  )

  useEffect(() => {
    if (!data.required || !onValidate) return

    onValidate(() => {
      if (selectedItems.length > 0) {
        setError(false)
        return false
      }
      setError(true)
      return `${data.label ?? data.key}${t('required')}`
    })

    return () => onValidate(() => false)
  }, [data.key, data.label, data.required, onValidate, selectedItems, t])

  const handleChange = (items: AssistantDatabaseItem[]) => {
    setError(false)
    onChange(createDbGptDatabaseSelectorValue(items))
  }

  return (
    <div className='node-item mb-4' data-key={data.key}>
      <div className='flex justify-between items-center'>
        <Label className='flex items-center atai-label'>
          {data.required && <span className='text-red-500'>*</span>}
          {data.label}
          {data.help && <QuestionTooltip content={data.help} />}
        </Label>
      </div>

      <div
        className={`mt-2 rounded-sm border px-3 py-3 ${error ? 'border-red-500' : 'border-input'} bg-search-input shadow-sm`}
      >
        <div className='flex items-center justify-between gap-2'>
          <span className='text-sm text-muted-foreground'>
            {selectedItems.length
              ? t('databaseConfig.selectedTableTotal', {
                  count: selectedItems.length,
                })
              : t('databaseConfig.noSelectedTable')}
          </span>

          <DatabaseSelectSheet value={selectedItems} onChange={handleChange}>
            <Button type='button' size='sm' variant='outline'>
              {t('databaseConfig.configure')}
            </Button>
          </DatabaseSelectSheet>
        </div>

        {selectedItems.length > 0 && (
          <div className='mt-3 flex flex-wrap gap-2'>
            {selectedItems.map((item) => (
              <Badge
                key={`${item.resourceType}:${item.id}`}
                variant='outline'
                className='max-w-full gap-1 whitespace-normal break-all'
              >
                <span>
                  {item.resourceType === 'view'
                    ? t('databaseConfig.view')
                    : t('databaseConfig.table')}
                </span>
                <span>{item.name || item.id}</span>
              </Badge>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
