import { forwardRef, useImperativeHandle, useMemo, useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { databaseCreatePost } from '@/servers'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
  Textarea,
} from '@gce/ui'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/auth-provider'
import { useToast } from '@/hooks/use-toast'
import DialogComp from '@/components/common/dialog'
import RequiredLabel from '@/components/data-table/required-label'

const buildFormSchema = (t: TFunction) =>
  z.object({
    name: z
      .string()
      .trim()
      .min(1, t('dbNameRequired'))
      .max(64, t('maxChars64'))
      .regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/, t('dbNamePattern')),
    description: z.string().trim().max(255, t('maxChars255')).optional(),
  })

type FormValues = z.infer<ReturnType<typeof buildFormSchema>>

type DatabaseCreateDialogProps = {
  onSuccess?: () => void
}

const DatabaseCreateDialog = forwardRef<
  { open: () => void },
  DatabaseCreateDialogProps
>(({ onSuccess }, ref) => {
  const { toast } = useToast()
  const { t } = useTranslation('space')
  const formSchema = useMemo(() => buildFormSchema(t), [t])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const { activeSpace } = useAuth()
  if (!activeSpace?.id) return

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      description: '',
    },
  })

  useImperativeHandle(ref, () => ({
    open() {
      form.reset({ name: '', description: '' })
      setOpen(true)
    },
  }))

  const handleSubmit = async (values: FormValues) => {
    setLoading(true)
    const payload = {
      database: {
        name: values.name.trim(),
        description: values.description?.trim() || undefined,
      },
      space_id: activeSpace?.id,
    }
    const { error } = await databaseCreatePost(payload)
    setLoading(false)
    if (error) return
    toast.success(t('createSuccess'))
    setOpen(false)
    onSuccess?.()
  }

  return (
    <DialogComp
      loading={loading}
      className='w-[520px]'
      title={t('createDatabase')}
      open={open}
      setOpen={setOpen}
      onSubmit={form.handleSubmit(handleSubmit)}
    >
      <Form {...form}>
        <FormField
          control={form.control}
          name='name'
          render={({ field }) => (
            <FormItem>
              <RequiredLabel>{t('dbName')}</RequiredLabel>
              <FormControl>
                <Input placeholder={t('dbNamePlaceholder')} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='description'
          render={({ field }) => (
            <FormItem className='mt-4'>
              <FormLabel>{t('dbDescription')}</FormLabel>
              <FormControl>
                <Textarea
                  placeholder={t('dbDescriptionPlaceholder')}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </Form>
    </DialogComp>
  )
})

export default DatabaseCreateDialog
