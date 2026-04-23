import { useEffect, useMemo } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Button,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormRequiredLabel,
  Input,
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  Textarea,
} from '@gce/ui'
import { Plus, X } from 'lucide-react'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import datatableSvg from '@/assets/svgs/datatable.svg'
import DialogComp from '@/components/common/dialog'
import LineClampTooltip from '@/components/common/line-clamp-tooltip'
import Table from '@/components/table'
import TableOpButtonGroup from '@/components/table/table-operate-button-group'
import type { TableColumn } from '@/components/table/type'
import type { DatabaseAnnotationViewItem } from '../types'
import SvgIcon from '@/components/common/svg-icon'
import DatabaseTablePng from '@/assets/imgs/database-table.png'
const buildCreateViewSchema = (t: TFunction) =>
  z.object({
    name: z.string().trim().min(1, t('databaseAnnotation.viewNameRequired')).max(64, t('maxChars64')),
    description: z.string().trim().max(255, t('maxChars255')).optional(),
  })

const buildCopyViewSchema = (t: TFunction) =>
  z.object({
    name: z.string().trim().min(1, t('databaseAnnotation.viewNameRequired')).max(64, t('maxChars64')),
  })

type CreateViewFormValues = z.infer<ReturnType<typeof buildCreateViewSchema>>
type CopyViewFormValues = z.infer<ReturnType<typeof buildCopyViewSchema>>

interface DatabaseAnnotationViewDialogsProps {
  currentTableName: string
  manageOpen: boolean
  createOpen: boolean
  copyOpen: boolean
  createLoading?: boolean
  copyLoading?: boolean
  deleteBlockedOpen: boolean
  views: DatabaseAnnotationViewItem[]
  copyName: string
  createName: string
  createDescription: string
  onManageOpenChange: (open: boolean) => void
  onCreateOpenChange: (open: boolean) => void
  onCopyOpenChange: (open: boolean) => void
  onDeleteBlockedOpenChange: (open: boolean) => void
  onCopyNameChange: (value: string) => void
  onCreateNameChange: (value: string) => void
  onCreateDescriptionChange: (value: string) => void
  onSelectView: (viewId: string) => void
  onStartCreate: () => void
  onStartCopy: (viewId: string) => void
  onStartDelete: (viewId: string) => void
  onSubmitCreate: () => void
  onSubmitCopy: () => void
}

export default function DatabaseAnnotationViewDialogs({
  currentTableName,
  manageOpen,
  createOpen,
  copyOpen,
  createLoading = false,
  copyLoading = false,
  deleteBlockedOpen,
  views,
  copyName,
  createName,
  createDescription,
  onManageOpenChange,
  onCreateOpenChange,
  onCopyOpenChange,
  onDeleteBlockedOpenChange,
  onCopyNameChange,
  onCreateNameChange,
  onCreateDescriptionChange,
  onSelectView,
  onStartCreate,
  onStartCopy,
  onStartDelete,
  onSubmitCreate,
  onSubmitCopy,
}: DatabaseAnnotationViewDialogsProps) {
  const { t } = useTranslation('space')
  const createViewSchema = useMemo(() => buildCreateViewSchema(t), [t])
  const copyViewSchema = useMemo(() => buildCopyViewSchema(t), [t])

  const viewColumns = useMemo<TableColumn<DatabaseAnnotationViewItem>[]>(
    () => [
      {
        key: 'name',
        title: t('databaseAnnotation.viewName'),
        dataIndex: 'name',
        className:'max-w-[150px]',
        render: (_value, view) => (
          <div className='flex items-center gap-2 w-full'>
            <SvgIcon name='view' className='size-5'></SvgIcon>
            <div className='min-w-0 flex-1'>
              <LineClampTooltip lines={1} className='text-[#344054] dark:text-text-primary'>
                {view?.name}
              </LineClampTooltip>
              <LineClampTooltip lines={1} className='text-[#98A2B3] dark:text-text-regular'>
                {view?.description || t('common.noDesc')}
              </LineClampTooltip>
            </div>
          </div>
        ),
      },
      {
        key: 'operate',
        title: t('common.operations'),
        dataIndex: 'operate',
        width: 120,
        fixed: 'right',
        render: (_value, view) => (
          <TableOpButtonGroup
            renderList={[
              {
                label: t('common.detail'),
                onClick: () => onSelectView(view!.id),
                className: '!pl-0'
              },
              {
                label: t('databaseAnnotation.copyView'),
                onClick: () => onStartCopy(view!.id),
              },
              {
                label: t('common.delete'),
                className: 'text-error',
                onClick: () => onStartDelete(view!.id),
              },
            ]}
            count={2}
          />
        ),
      },
    ],
    [onSelectView, onStartCopy, onStartDelete, t]
  )

  const createForm = useForm<CreateViewFormValues>({
    resolver: zodResolver(createViewSchema),
    defaultValues: {
      name: createName,
      description: createDescription,
    },
  })
  const copyForm = useForm<CopyViewFormValues>({
    resolver: zodResolver(copyViewSchema),
    defaultValues: {
      name: copyName,
    },
  })

  useEffect(() => {
    createForm.reset({
      name: createName,
      description: createDescription,
    })
  }, [createDescription, createForm, createName, createOpen])

  useEffect(() => {
    copyForm.reset({ name: copyName })
  }, [copyForm, copyName, copyOpen])

  return (
    <>
      <Sheet open={manageOpen} onOpenChange={onManageOpenChange}>
        <SheetContent
          side='right'
          overlayProps={{
            className:
              'bg-[rgba(16,24,40,0.35)] backdrop-blur-[1px] data-[state=open]:fade-in-0',
          }}
          className='md:w-[478px] p-0 sm:w-[378px] [&>button]:hidden flex flex-col gap-0'
        >
          <SheetHeader className='border-b border-[#EAECF0] px-4 py-4 dark:border-b1 dark:bg-background'>
            <div className='flex items-center justify-between'>
              <SheetTitle className='text-[16px] font-semibold text-[#101828] dark:text-text-primary'>
                {t('databaseAnnotation.manageViews')}
              </SheetTitle>
              <button
                type='button'
                className='text-[#98A2B3]'
                onClick={() => onManageOpenChange(false)}
              >
                <X className='size-4' />
              </button>
            </div>
          </SheetHeader>

          <div className='border-b border-[#EAECF0] px-4 py-4 dark:border-b1 dark:bg-background'>
            <div className='flex items-center justify-between gap-3'>
              <div className='inline-flex items-center gap-2 text-[14px] font-medium text-[#344054] dark:text-text-primary'>
                <div className='flex h-7 w-7 min-w-7 items-center justify-center rounded-[6px] bg-[#FFF4D9]'>
                  <img src={datatableSvg} alt='' className='w-[24px]' />
                </div>
                <span className=' line-clamp-2'>
                  {t('databaseAnnotation.currentTableLabel', {
                    name: currentTableName,
                  })}
                </span>
              </div>
              <Button
                className='h-8 rounded-[4px] bg-[#2F6BFF] px-3 text-[12px] hover:bg-[#1D4ED8]'
                onClick={onStartCreate}
              >
                <Plus className='mr-1 size-3.5' />
                {t('databaseAnnotation.newView')}
              </Button>
            </div>
          </div>

          <div className='flex-1 overflow-auto px-4 py-4 dark:bg-background'>
            <Table
              data={views}
              rowKey='id'
              headerTextAlign='left'
              columns={viewColumns}
              boxClassName='overflow-hidden w-full'
              className=''
            />
          </div>

          <SheetFooter className='border-t border-[#EAECF0] px-4 py-4 sm:flex-row sm:justify-end sm:space-x-2 dark:border-b1 dark:bg-background'>
            <Button
              variant='outline'
              className='h-8 rounded-[4px] border-[#D0D5DD] px-3 text-[12px]'
              onClick={() => onManageOpenChange(false)}
            >
              {t('common.cancel')}
            </Button>
            {/* <Button
              className='h-8 rounded-[4px] bg-[#2F6BFF] px-3 text-[12px] hover:bg-[#1D4ED8]'
              onClick={() => onManageOpenChange(false)}
            >
              {t('common.save')}
            </Button> */}
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <DialogComp
        open={createOpen}
        setOpen={onCreateOpenChange}
        title={t('databaseAnnotation.newView')}
        className='w-[538px]'
        loading={createLoading}
        onSubmit={createForm.handleSubmit(() => onSubmitCreate())}
      >
        <Form {...createForm}>
          <div className='space-y-5'>
            <FormField
              control={createForm.control}
              name='name'
              render={({ field }) => (
                <FormItem>
                  <FormRequiredLabel className=''>
                    {t('databaseAnnotation.viewName')}
                  </FormRequiredLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder={t('common.pleaseInput')}
                      onChange={(event) => {
                        field.onChange(event)
                        onCreateNameChange(event.target.value)
                      }}
                      className=''
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={createForm.control}
              name='description'
              render={({ field }) => (
                <FormItem>
                  <FormLabel className=''>
                    {t('databaseAnnotation.viewDescription')}
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder={t('common.pleaseInput')}
                      onChange={(event) => {
                        field.onChange(event)
                        onCreateDescriptionChange(event.target.value)
                      }}
                      maxLength={200}
                      showCount
                      className=''
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </Form>
      </DialogComp>

      <DialogComp
        open={copyOpen}
        setOpen={onCopyOpenChange}
        title={t('databaseAnnotation.copyView')}
        className='w-[286px]'
        loading={copyLoading}
        onSubmit={copyForm.handleSubmit(() => onSubmitCopy())}
      >
        <Form {...copyForm}>
          <FormField
            control={copyForm.control}
            name='name'
            render={({ field }) => (
              <FormItem>
                <FormRequiredLabel className=''>
                  {t('databaseAnnotation.viewName')}
                </FormRequiredLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder={t('common.pleaseInput')}
                    onChange={(event) => {
                      field.onChange(event)
                      onCopyNameChange(event.target.value)
                    }}
                    className=''
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </Form>
      </DialogComp>

      <DialogComp
        open={deleteBlockedOpen}
        setOpen={onDeleteBlockedOpenChange}
        title={t('common.tip')}
        className='w-[320px]'
        customFooterRender={() => (
          <div className='flex-shrink-0 mt-2 flex justify-end gap-2'>
            <Button
              className='h-8 rounded-[4px] bg-[#2F6BFF] px-3 text-[12px] hover:bg-[#1D4ED8]'
              onClick={() => onDeleteBlockedOpenChange(false)}
            >
              {t('common.confirm')}
            </Button>
          </div>
        )}
      >
        <div className='text-[14px] leading-6 text-[#344054] dark:text-text-primary'>
          {t('databaseAnnotation.deleteBlocked')}
        </div>
      </DialogComp>
    </>
  )
}
