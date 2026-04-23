import { useEffect, useMemo, useState } from 'react'

import { zodResolver } from '@hookform/resolvers/zod'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormRequiredLabel,
  Input,
} from '@gce/ui'
import Cascader from '@gce/ui/custom/cascader'
import type { TFunction } from 'i18next'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'

import DialogComp from '@/components/common/dialog'

export type SceneTagFormValues = {
  tagName: string
  key: string
  parentId?: number
  displayOrder?: number
}

export type SceneTagParentOption = {
  id: string
  label: string
  value: string
  children?: SceneTagParentOption[]
}

export type SceneTagParentDefaultValue = {
  label: string
  value: string
}

type SceneTagDialogFormValues = {
  tagName: string
  key: string
  parentId: string
  displayOrder: string
}

type SceneTagDialogProps = {
  open: boolean
  mode: 'create' | 'edit'
  initialValue?: SceneTagFormValues
  parentOptions?: SceneTagParentOption[]
  parentDefaultValue?: SceneTagParentDefaultValue[]
  loading?: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (values: SceneTagFormValues) => void
}

const buildFormSchema = (t: TFunction) =>
  z.object({
    tagName: z
      .string()
      .trim()
      .min(1, t('page.agentVendor.sceneTag.validation.tagNameRequired'))
      .max(15, t('page.agentVendor.sceneTag.validation.tagNameMaxLength')),
    key: z
      .string()
      .trim()
      .min(1, t('page.agentVendor.sceneTag.validation.keyRequired'))
      .max(100, t('page.agentVendor.sceneTag.validation.keyMaxLength')),
    parentId: z.string(),
    displayOrder: z
      .string()
      .regex(
        /^\d*$/,
        t('page.agentVendor.sceneTag.validation.displayOrderNumber'),
      ),
  })

export function SceneTagDialog({
  open,
  mode,
  initialValue,
  parentOptions = [],
  parentDefaultValue = [],
  loading,
  onOpenChange,
  onSubmit,
}: SceneTagDialogProps) {
  const [cascaderKey, setCascaderKey] = useState(0)
  const { t } = useTranslation()
  const formSchema = useMemo(() => buildFormSchema(t), [t])
  const form = useForm<SceneTagDialogFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      tagName: '',
      key: '',
      parentId: '',
      displayOrder: '',
    },
  })

  const tagName = form.watch('tagName')
  const keyValue = form.watch('key')
  const parentId = form.watch('parentId')

  useEffect(() => {
    if (!open) return

    form.reset({
      tagName: initialValue?.tagName ?? '',
      key: initialValue?.key ?? '',
      parentId: initialValue?.parentId ? String(initialValue.parentId) : '',
      displayOrder:
        initialValue?.displayOrder === undefined
          ? ''
          : String(initialValue.displayOrder),
    })
    setCascaderKey((current) => current + 1)
  }, [form, initialValue, open])

  const handleSubmit = (values: SceneTagDialogFormValues) => {
    onSubmit({
      tagName: values.tagName.trim(),
      key: values.key.trim(),
      parentId: values.parentId ? Number(values.parentId) : 0, //父级为0
      displayOrder: values.displayOrder ? Number(values.displayOrder) : undefined,
    })
  }

  const handleClearParent = () => {
    form.setValue('parentId', '', {
      shouldDirty: true,
      shouldValidate: true,
    })
    setCascaderKey((current) => current + 1)
  }

  return (
    <DialogComp
      open={open}
      title={
        mode === 'create'
          ? t('page.agentVendor.sceneTag.dialog.createTitle')
          : t('page.agentVendor.sceneTag.dialog.editTitle')
      }
      className='min-w-[480px]'
      loading={loading}
      setOpen={onOpenChange}
      onSubmit={form.handleSubmit(handleSubmit)}
    >
      <Form {...form}>
        <div className='space-y-5'>
          <FormField
            control={form.control}
            name='tagName'
            render={({ field }) => (
              <FormItem>
                <FormRequiredLabel>
                  {t('page.agentVendor.sceneTag.fields.tagName')}
                </FormRequiredLabel>
                <FormControl>
                  <Input
                    showCount
                    maxLength={15}
                    placeholder={t(
                      'page.agentVendor.sceneTag.placeholder.tagName',
                    )}
                    {...field}
                  />
                </FormControl>
                {/* <div className='mt-1 text-right text-xs text-text-secondary'>
                  {tagName.length}/15
                </div> */}
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='key'
            render={({ field }) => (
              <FormItem>
                <FormRequiredLabel>key</FormRequiredLabel>
                <FormControl>
                  <Input
                    showCount
                    maxLength={30}
                    placeholder={t('page.agentVendor.sceneTag.placeholder.key')}
                    {...field}
                  />
                </FormControl>
                {/* <div className='mt-1 text-right text-xs text-text-secondary'>
                  {keyValue.length}/100
                </div> */}
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='parentId'
            render={() => (
              <FormItem>
                <div className='mb-2 flex items-center justify-between text-sm font-medium text-text-primary'>
                  <FormLabel>
                    {t('page.agentVendor.sceneTag.fields.parentTag')}
                  </FormLabel>
                  {/* {parentId ? (
                    <button
                      type='button'
                      className='text-xs text-primary hover:text-primary/80'
                      onClick={handleClearParent}
                    >
                      {t('page.agentVendor.sceneTag.clearParent')}
                    </button>
                  ) : null} */}
                </div>
                <FormControl>
                  <Cascader
                    key={cascaderKey}
                    allowAnyLevel
                    close
                    options={parentOptions}
                    defaultValue={parentDefaultValue}
                    placeholder={t(
                      'page.agentVendor.sceneTag.placeholder.parentTag',
                    )}
                    onChange={(value: Array<string | number>) => {
                      const nextParentId = value.at(-1)
                      form.setValue(
                        'parentId',
                        nextParentId ? String(nextParentId) : '',
                        {
                          shouldDirty: true,
                          shouldValidate: true,
                        },
                      )
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='displayOrder'
            render={({ field }) => (
              <FormItem>
                <FormLabel className='text-text-primary'>
                  {t('page.agentVendor.sceneTag.fields.displayOrder')}
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder={t(
                      'page.agentVendor.sceneTag.placeholder.displayOrder',
                    )}
                    {...field}
                    type='number'
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </Form>
    </DialogComp>
  )
}
