import { useTranslation } from 'react-i18next'
// import { Input, Textarea } from '@gce/ui';
import UploadImage from '@/components/upload/upload-image';
// import { Form, FormItem } from '@/components/form';
import DialogComp from '@/components/common/dialog';
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
  FormRequiredLabel,
  Textarea,
} from '@gce/ui'
import { useForm, type ControllerRenderProps } from 'react-hook-form';
import { useEffect, useMemo, useState } from 'react';

import { useToast } from '@/hooks/use-toast';
import { spaceSpaceCreateGroupSpacePost, spaceSpaceDownloadGroupLogoGet, spaceSpaceUpdateGroupSpacePost } from '@/servers';

export function CreateTeamSpace({ spaceId, spaceItem, open, setOpen, onSubmit }: any) {
  const { t, i18n } = useTranslation()
  const formSchema = useMemo(() => {
    return z
      .object({
        space_id: z.number().optional(),
        name: z.string().min(1, t('page.space.spaceTeamPlaceHolder')).max(20, t('space:maxChars20')),
        remark: z.string('').max(100, t('space:maxChars100')).optional(),
        file: z.custom<File>((val) => val instanceof File).optional(),
      })
      .superRefine((data, ctx) => {
        const isCreateMode = !data.space_id
        if (isCreateMode && !(data.file instanceof File)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['file'],
            message: t('page.space.spaceLogoPlaceholder'),
          })
        }
      })
  }, [t])
  type FormValues = z.infer<typeof formSchema>
  // 2. 初始化 useForm
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      space_id: undefined,
      name: '',
      file: undefined,
      remark: undefined
    },
  })
  const [file] = form.watch(['file'])
  const [loading, setLoading] = useState(false);
  const { message } = useToast()
  const handleFileUploadSuccess = (
    field: ControllerRenderProps<FormValues>,
    _path: string,
    _fileName: string,
    files: File[]
  ) => {
    const nextFile = files?.[0]
    if (nextFile) {
      field.onChange(nextFile)
      form.clearErrors('file')
    } else {
      field.onChange(undefined)
    }
  }
  const handleSubmit = async (dataForm: FormValues) => {
    setLoading(true)
    const params = {
      ...dataForm,
      remark: dataForm.remark || '',
      space_id: dataForm.space_id as number
    }
    const { error } = params.space_id
      ? await spaceSpaceUpdateGroupSpacePost(
        params as unknown as Parameters<typeof spaceSpaceUpdateGroupSpacePost>[0]
      )
      : await spaceSpaceCreateGroupSpacePost(
        params as unknown as Parameters<typeof spaceSpaceCreateGroupSpacePost>[0]
      )
    if (!error) {
      message({
        title: params.space_id ? t('common.editSuccess') : t('common.createSuccess'),
        variant: 'success',
        description: ''
      })
      onSubmit()
      setOpen(false);
    }
    setLoading(false);

  }
  const getDetails = async () => {
    if (spaceItem) {
      form.reset({
        space_id: spaceId,
        file: undefined,
        name: spaceItem.name || '',
        remark: spaceItem.remark || '',
      })
    }
    getSpaceImageUrlById(spaceId)
  }
  const [url, setUrl] = useState('')
  // 空间logo
  const getSpaceImageUrlById = async (id: string) => {
    try {
      const { data, error } = await spaceSpaceDownloadGroupLogoGet(
        { space_id: id as any },
        { responseType: 'blob' }
      )
      if (error || !data) return ''

      const blob = new Blob([data as BlobPart], { type: 'image/jpeg' })
      const url = URL.createObjectURL(blob)
      console.log(form.getValues())
      setUrl(url);

    } catch (err) {
      console.error(`Failed to load logo for ${id}`, err)
      return ''
    }
  }
  useEffect(() => {
    if (!open) {
      form.reset();
      setUrl('')
      // form.resetFields()
      // clearForm();
    } else {
      if (spaceId) {
        getDetails()
      }
    }
  }, [open])
  return (
    <DialogComp
      open={open}
      setOpen={setOpen}
      title={spaceId ? t('page.space.editTeamSpace') : t('page.space.createTeamSpace')}
      onSubmit={form.handleSubmit(handleSubmit)}
      loading={loading}
      className='w-[600px]'
    >
      <Form {...form}>
        <FormField
          control={form.control}
          name='name'
          render={({ field }) => (
            <FormItem>
              <div className='flex items-center justify-between'>
                <FormRequiredLabel >{t('page.space.spaceTeam')}</FormRequiredLabel>
                <span className='text-text-secondary text-xs'>{String(field.value ?? '').length}/20</span>
              </div>
              <FormControl>
                <Input placeholder={t('common.pleaseInput')} {...field} maxLength={20} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='file'
          render={({ field }) => (
            <FormItem>
              <FormRequiredLabel >{t('page.space.spaceLogo')}</FormRequiredLabel>
              <FormControl>
                <div>
                  <UploadImage
                    // value={field.value as any}
                    value={url}
                    filekey="file"
                    // uploadUrl={__APP_ENV__.BASE_URL + '/api/v1/knowledge/upload'}
                    accept={['png', 'jpg', 'jpeg', 'svg']}
                    className={`mt-1`}
                    onSuccess={(path, fileName, files) => {
                      handleFileUploadSuccess(field, path, fileName, files)
                    }} />
                  {!file && !url && <p>
                    <span className="text-xs text-text-regular">
                      {t('page.system.teamSpace.logoSuffixTips')}
                    </span>
                  </p>}
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='remark'
          render={({ field }) => (
            <FormItem>
              <div className='flex items-center justify-between'>
                <FormLabel >{t('common.description')}</FormLabel>
                <span className='text-text-secondary text-xs'>{String(field.value ?? '').length}/100</span>
              </div>
              <FormControl>
                <Textarea placeholder={t('common.pleaseInput')} {...field} rows={4} maxLength={100} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </Form>
    </DialogComp>
  )
}
