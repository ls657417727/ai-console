import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

import {
  Button,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
  FormRequiredLabel,
  Input,
} from '@gce/ui'
import DialogComp from '@/components/common/dialog'
import UploadImage from '@/components/upload/upload-image'
import { useToast } from '@/hooks/use-toast'
import { fileUploadPost, type FileUploadPostBody } from '@/servers'
import { getImageUrlById } from '@/lib/utils'

const VENDOR_NAME_MAX_LENGTH = 30 as const
const VENDOR_TYPE_MAX_LENGTH = 50 as const

type VendorFormValues = {
  name: string
  icon: string
  type: string
}

interface VendorFormProps {
  mode: 'create' | 'edit'
  open: boolean
  initialData?: { id: number; name: string; icon: string; type?: string } | null
  onSubmit: (values: { name: string; icon: string; type: string }) => void
  onOpenChange: (open: boolean) => void
}

const createFormSchema = (t: (key: string) => string) =>
  z.object({
    name: z
      .string()
      .trim()
      .min(1, t('page.opManageCenter.modelVendor.vendor.pleaseInputVendorName'))
      .max(VENDOR_NAME_MAX_LENGTH, t('page.opManageCenter.modelVendor.vendor.vendorNameMaxLength')),
    icon: z.string().trim().min(1, t('page.opManageCenter.modelVendor.vendor.pleaseUploadVendorIcon')),
    type: z
      .string()
      .trim()
      .min(1, t('page.opManageCenter.modelVendor.vendor.pleaseInputVendorType'))
      .max(VENDOR_TYPE_MAX_LENGTH, t('page.opManageCenter.modelVendor.vendor.vendorTypeMaxLength')),
  })

export interface VendorFormRef {
  reset: () => void
}

export const VendorForm = forwardRef<VendorFormRef, VendorFormProps>(
  ({ mode, open, initialData, onSubmit, onOpenChange }, ref) => {
    const { t } = useTranslation()
    const { toast } = useToast()
    const [iconPreview, setIconPreview] = useState('')
    const [saving, setSaving] = useState(false)

    const formSchema = useMemo(() => createFormSchema(t), [t])

    const form = useForm<VendorFormValues>({
      resolver: zodResolver(formSchema),
      defaultValues: { name: '', icon: '', type: '' },
      mode: 'onChange',
    })

    // Expose methods to parent
    useImperativeHandle(
      ref,
      () => ({
        reset: () => {
          form.reset({ name: '', icon: '', type: '' })
          setIconPreview('')
        },
      }),
      [form]
    )

    // Reset preview when dialog closes
    useEffect(() => {
      if (!open) {
        setIconPreview('')
      }
    }, [open])

    // Load initial data for edit mode
    useEffect(() => {
      if (open && mode === 'edit' && initialData) {
        form.reset({
          name: initialData.name || '',
          icon: initialData.icon || '',
          type: initialData.type || '',
        })
        const loadIcon = async () => {
          const previewUrl = initialData.icon
            ? await getImageUrlById(initialData.icon)
            : ''
          setIconPreview(previewUrl)
        }
        loadIcon()
      } else if (open && mode === 'create') {
        form.reset({ name: '', icon: '', type: '' })
        setIconPreview('')
      }
    }, [open, mode, initialData, form])

    const handleSubmit = useCallback(
      async (values: VendorFormValues) => {
        const name = values.name.trim()
        const type = values.type.trim()
        if (!name || !values.icon || !type) return

        setSaving(true)
        try {
          onSubmit({ name, icon: values.icon, type })
        } catch {
          toast.error(mode === 'create' ? t('page.opManageCenter.modelVendor.vendor.createFailed') : t('page.opManageCenter.modelVendor.vendor.updateFailed'))
        } finally {
          setSaving(false)
        }
      },
      [mode, onSubmit, toast, t]
    )

    const handleUploadSuccess = useCallback(
      async (_url: string, _fileName: string, files?: File[]) => {
        const file = files?.[0]
        if (!file) {
          form.setValue('icon', '', { shouldValidate: true })
          setIconPreview('')
          return
        }

        try {
          const formData = new FormData()
          formData.append('file', file)
          const payload = formData as unknown as FileUploadPostBody
          const { data, error } = await fileUploadPost(payload, {
            headers: { 'Content-Type': 'multipart/form-data' },
          })

          if (error || !data?.result) {
            toast.error(t('uploadFile.uploadFailed'))
            return
          }

          form.setValue('icon', String(data.result), { shouldValidate: true })
          setIconPreview(URL.createObjectURL(file))
        } catch {
          toast.error(t('uploadFile.uploadFailed'))
        }
      },
      [form, toast, t]
    )

    return (
      <DialogComp
        open={open}
        setOpen={onOpenChange}
        className='min-w-[500px]'
        title={mode === 'create' ? t('page.opManageCenter.modelVendor.vendor.createVendor') : t('page.opManageCenter.modelVendor.vendor.editVendor')}
        customFooterRender={() => (
          <div className='flex justify-end gap-2'>
            <Button variant='outline' onClick={() => onOpenChange(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              onClick={form.handleSubmit(handleSubmit)}
              disabled={saving}
            >
              {t('common.save')}
            </Button>
          </div>
        )}
      >
        <Form {...form}>
          <div className='flex flex-col gap-4'>
            <FormField
              control={form.control}
              name='name'
              render={({ field }) => (
                <FormItem>
                  <FormRequiredLabel>{t('page.opManageCenter.modelVendor.vendor.vendorName')}</FormRequiredLabel>
                  <FormControl>
                    <Input placeholder={t('page.opManageCenter.modelVendor.vendor.pleaseInputVendorName')} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='type'
              render={({ field }) => (
                <FormItem>
                  <FormRequiredLabel>{t('page.opManageCenter.modelVendor.vendor.vendorType')}</FormRequiredLabel>
                  <FormControl>
                    <Input
                      placeholder={t('page.opManageCenter.modelVendor.vendor.pleaseInputVendorType')}
                      disabled={mode === 'edit'}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='icon'
              render={() => (
                <FormItem>
                  <FormRequiredLabel>{t('page.opManageCenter.modelVendor.vendor.vendorIcon')}</FormRequiredLabel>
                  <FormControl>
                    <UploadImage
                      filekey='file'
                      value={iconPreview}
                      onSuccess={handleUploadSuccess}
                      accept={['png', 'jpg', 'jpeg', 'svg']}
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
)

VendorForm.displayName = 'VendorForm'
