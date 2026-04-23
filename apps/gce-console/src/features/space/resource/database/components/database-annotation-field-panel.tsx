import { useMemo } from 'react'
import {
  Input,
  Switch,
} from '@gce/ui'
import { useTranslation } from 'react-i18next'
import Table from '@/components/table'
import MoreActionButtonGroup from '@/components/table/more-action-button-group'
import SearchForm, {
  type TableFormSearchConfig,
} from '@/components/table/table-form-search'
import type { TableColumn } from '@/components/table/type'
import type {
  DatabaseAnnotationFieldItem,
  DatabaseAnnotationFilterState,
} from '../types'
import Tag from '@gce/ui/custom/tag'

interface DatabaseAnnotationFieldPanelProps {
  fields: DatabaseAnnotationFieldItem[]
  filters: DatabaseAnnotationFilterState
  selectedFieldIds: string[]
  onFiltersChange: (filters: DatabaseAnnotationFilterState) => void
  onToggleFieldSelection: (fieldId: string, checked: boolean) => void
  onToggleAllSelection: (checked: boolean) => void
  onUpdateField: (
    fieldId: string,
    updater: (field: DatabaseAnnotationFieldItem) => DatabaseAnnotationFieldItem
  ) => void
  onBulkAction: (
    action: 'markSensitive' | 'clearSensitive' | 'openQuery' | 'closeQuery'
  ) => void
}

const getStatusText = (value: boolean, yesText: string, noText: string) =>
  value ? yesText : noText

type FieldSearchFormValues = Partial<DatabaseAnnotationFilterState>

export default function DatabaseAnnotationFieldPanel({
  fields,
  filters,
  selectedFieldIds,
  onFiltersChange,
  onToggleFieldSelection,
  onToggleAllSelection,
  onUpdateField,
  onBulkAction,
}: DatabaseAnnotationFieldPanelProps) {
  const { t } = useTranslation('space')
  const hasSelectedFields = selectedFieldIds.length > 0

  const searchOptions: TableFormSearchConfig<FieldSearchFormValues> = useMemo(
    () => ({
      searchFields: [
        {
          key: 'keyword',
          type: 'searchInput',
          placeholder: t('databaseAnnotation.searchFieldPlaceholder'),
          itemWidth: 180,
        },
        {
          key: 'openQuery',
          type: 'select',
          placeholder: t('databaseAnnotation.openQueryStatus'),
          options: [
            { label: t('databaseAnnotation.opened'), value: 'open' },
            { label: t('databaseAnnotation.closed'), value: 'closed' },
          ],
          itemWidth: 120,
        },
        {
          key: 'sensitive',
          type: 'select',
          placeholder: t('databaseAnnotation.sensitiveStatus'),
          options: [
            { label: t('databaseAnnotation.yes'), value: 'yes' },
            { label: t('databaseAnnotation.no'), value: 'no' },
          ],
          itemWidth: 120,
        },
        {
          key: 'required',
          type: 'select',
          placeholder: t('databaseAnnotation.requiredStatus'),
          options: [
            { label: t('databaseAnnotation.yes'), value: 'yes' },
            { label: t('databaseAnnotation.no'), value: 'no' },
          ],
          itemWidth: 120,
        },
      ],
    }),
    [t]
  )

  const handleSearchFormChange = (
    values:
      | Record<string, unknown>
      | ((prev: Record<string, unknown>) => Record<string, unknown>)
  ) => {
    const currentValues = {
      keyword: filters.keyword || undefined,
      openQuery: filters.openQuery === 'all' ? undefined : filters.openQuery,
      sensitive: filters.sensitive === 'all' ? undefined : filters.sensitive,
      required: filters.required === 'all' ? undefined : filters.required,
    }
    const nextValues =
      typeof values === 'function' ? values(currentValues) : values

    onFiltersChange({
      keyword: String(nextValues.keyword ?? ''),
      openQuery:
        (nextValues.openQuery as DatabaseAnnotationFilterState['openQuery']) ||
        'all',
      sensitive:
        (nextValues.sensitive as DatabaseAnnotationFilterState['sensitive']) ||
        'all',
      required:
        (nextValues.required as DatabaseAnnotationFilterState['required']) ||
        'all',
    })
  }

  const handleSearchFormReset = () => {
    onFiltersChange({
      keyword: '',
      openQuery: 'all',
      sensitive: 'all',
      required: 'all',
    })
  }

  const filteredFields = useMemo(() => {
    return fields.filter((field) => {
      const matchesKeyword =
        !filters.keyword.trim() ||
        `${field.name}${field.description}${field.annotatedDescription}`
          .toLowerCase()
          .includes(filters.keyword.trim().toLowerCase())
      const matchesOpenQuery =
        filters.openQuery === 'all' ||
        (filters.openQuery === 'open' ? field.openQuery : !field.openQuery)
      const matchesSensitive =
        filters.sensitive === 'all' ||
        (filters.sensitive === 'yes' ? field.sensitive : !field.sensitive)
      const matchesRequired =
        filters.required === 'all' ||
        (filters.required === 'yes' ? field.required : !field.required)

      return (
        matchesKeyword &&
        matchesOpenQuery &&
        matchesSensitive &&
        matchesRequired
      )
    })
  }, [fields, filters])

  const columns = useMemo<TableColumn<DatabaseAnnotationFieldItem>[]>(
    () => [
      {
        key: 'name',
        title: t('databaseAnnotation.fieldName'),
        dataIndex: 'name',
        width: 140,
      },
      {
        key: 'type',
        title: t('databaseAnnotation.fieldType'),
        dataIndex: 'type',
        width: 120,
      },
      {
        key: 'description',
        title: t('databaseAnnotation.description'),
        dataIndex: 'description',
        width: 140,
      },
      {
        key: 'required',
        title: t('databaseAnnotation.required'),
        dataIndex: 'required',
        width: 150,
        render: (_value, field) => (
          <div className='flex items-center gap-2'>
            {/* <Switch
              disabled
              checked={field?.required}
              onCheckedChange={(checked) =>
                onUpdateField(field!.id, (currentField) => ({
                  ...currentField,
                  required: checked,
                }))
              }
            /> */}
            {/* <span
              className={field?.required ? 'text-primary' : 'text-text-regular dark:text-text-regular'}
            >
              {getStatusText(
                Boolean(field?.required),
                t('databaseAnnotation.yes'),
                t('databaseAnnotation.no')
              )}
            </span> */}
            <Tag type={field?.required ? 'primary' : 'info'} >
              {getStatusText(
                Boolean(field?.required),
                t('databaseAnnotation.yes'),
                t('databaseAnnotation.no')
              )}
            </Tag>

          </div>
        ),
      },
      {
        key: 'annotatedDescription',
        title: t('databaseAnnotation.annotatedDescription'),
        dataIndex: 'annotatedDescription',
        width: 220,
        render: (_value, field) => (
          <Input
            value={field?.annotatedDescription || ''}
            onChange={(event) =>
              onUpdateField(field!.id, (currentField) => ({
                ...currentField,
                annotatedDescription: event.target.value,
              }))
            }
            className='h-7 rounded-[4px] border-[#D0D5DD] bg-white px-2.5 text-[12px] dark:border-b1 dark:bg-background'
            placeholder={t('databaseAnnotation.inputAnnotatedDescription')}
          />
        ),
      },
      {
        key: 'openQuery',
        title: t('databaseAnnotation.openQuery'),
        dataIndex: 'openQuery',
        width: 140,
        render: (_value, field) => (
          <div className='flex items-center gap-2'>
            <Switch
              checked={field?.openQuery}
              onCheckedChange={(checked) =>
                onUpdateField(field!.id, (currentField) => ({
                  ...currentField,
                  openQuery: checked,
                }))
              }
            />
            <span
              className={field?.openQuery ? 'text-[#5B6B95] dark:text-text-primary' : 'text-[#98A2B3] dark:text-text-regular'}
            >
              {getStatusText(
                Boolean(field?.openQuery),
                t('databaseAnnotation.yes'),
                t('databaseAnnotation.no')
              )}
            </span>
          </div>
        ),
      },
      {
        key: 'sensitive',
        title: t('databaseAnnotation.sensitiveStatus'),
        dataIndex: 'sensitive',
        width: 140,
        render: (_value, field) => (
          <div className='flex items-center gap-2'>
            <Switch
              checked={field?.sensitive}
              onCheckedChange={(checked) =>
                onUpdateField(field!.id, (currentField) => ({
                  ...currentField,
                  sensitive: checked,
                }))
              }
            />
            <span
              className={field?.sensitive ? 'text-[#5B6B95] dark:text-text-primary' : 'text-[#98A2B3] dark:text-text-regular'}
            >
              {getStatusText(
                Boolean(field?.sensitive),
                t('databaseAnnotation.yes'),
                t('databaseAnnotation.no')
              )}
            </span>
          </div>
        ),
      },
    ],
    [onUpdateField, t]
  )

  return (
    <div className='flex min-h-0 flex-col pt-4 pb-2 h-full overflow-hidden'>

      <div className='flex items-center gap-4'>

        <div className=''>
          <MoreActionButtonGroup
            // disabled={!hasSelectedFields}
            count={2}
            dropdownClassName='size-8 text-text-regular hover:text-primary dark:hover:text-text-primary'
            renderList={[
              {
                label: t('databaseAnnotation.markSensitive'),
                variant: 'default',
                disabled: !hasSelectedFields,
                onClick: () => onBulkAction('markSensitive'),
              },
              {
                label: t('databaseAnnotation.enableQuery'),
                variant: 'default',
                disabled: !hasSelectedFields,
                onClick: () => onBulkAction('openQuery'),
              },
              {
                label: t('databaseAnnotation.clearSensitive'),
                variant: 'outline',
                disabled: !hasSelectedFields,
                onClick: () => onBulkAction('clearSensitive'),
              },
              {
                label: t('databaseAnnotation.disableQuery'),
                variant: 'outline',
                className: 'border-[#D0D5DD] text-[#667085]',
                disabled: !hasSelectedFields,
                onClick: () => onBulkAction('closeQuery'),
              },
            ]}
          />
        </div>
        <SearchForm
          options={searchOptions}
          onChange={handleSearchFormChange}
          onReset={handleSearchFormReset}
          showActions
          visibleThreshold={2}
          className='py-0'
        />

      </div>

      <div className='mt-3 min-h-0 flex-1'>
        <Table
          data={filteredFields}
          columns={columns}
          rowKey='id'
          headerTextAlign='left'
          boxClassName='min-w-[700px] h-full'
          rowSelection={{
            selectKeys: selectedFieldIds,
            onRowSelectionChange: (selectedRows) => {
              const selectedIds = selectedRows.map((row) => row.id)
              filteredFields.forEach((field) => {
                onToggleFieldSelection(field.id, selectedIds.includes(field.id))
              })
            },
          }}
          onRowSelectionChange={(selectedRows) => {
            const selectedIds = selectedRows.map((row) => row.id)
            filteredFields.forEach((field) => {
              onToggleFieldSelection(field.id, selectedIds.includes(field.id))
            })
          }}
          showJumpInput={false}
        />
      </div>
    </div>
  )
}
