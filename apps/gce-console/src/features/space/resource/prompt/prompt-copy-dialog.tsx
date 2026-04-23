import { forwardRef, useImperativeHandle, useMemo, useState } from 'react'
import { z } from 'zod'
import type { TFunction } from 'i18next'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Form, FormControl, FormField, FormItem, FormMessage, Input } from '@gce/ui'
import { useTranslation } from 'react-i18next'
import DialogComp from '@/components/common/dialog'
import RequiredLabel from '@/components/data-table/required-label'
import { useToast } from '@/hooks/use-toast'
import { promptTemplateCopyPost } from '@/servers'

const buildFormSchema = (t: TFunction) =>
  z.object({
    name: z
      .string()
      .trim()
      .min(1, t('space:prompt.nameRequired'))
      .max(100, t('space:maxChars100')),
  })

type FormValues = z.infer<ReturnType<typeof buildFormSchema>>

type OpenPayload = {
  id: number
  name?: string
}

type PromptCopyDialogProps = {
  onSuccess?: () => void
}

const PromptCopyDialog = forwardRef<{ open: (payload: OpenPayload) => void }, PromptCopyDialogProps>(
  ({ onSuccess }, ref) => {
    const { toast } = useToast()
    const { t } = useTranslation('space')
    const formSchema = useMemo(() => buildFormSchema(t), [t])
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [targetId, setTargetId] = useState<number | null>(null)

    const form = useForm<FormValues>({
      resolver: zodResolver(formSchema),
      defaultValues: {
        name: '',
      },
    })

    useImperativeHandle(ref, () => ({
      open(payload: OpenPayload) {
        setTargetId(payload.id)
        form.reset({
          name: payload.name ? t('prompt.copyName', { name: payload.name }) : '',
        })
        setOpen(true)
      },
    }))

    const handleSubmit = async (values: FormValues) => {
      if (!targetId) {
        toast.error(t('prompt.missingTemplateId'))
        return
      }
      setLoading(true)
      const { error } = await promptTemplateCopyPost({
        id: targetId,
        name: values.name.trim(),
      })
      setLoading(false)
      if (error) return
      toast.success(t('prompt.copySuccess'))
      setOpen(false)
      onSuccess?.()
    }

    return (
      <DialogComp
        loading={loading}
        className="w-[520px]"
        title={t('prompt.copyTemplateTitle')}
        open={open}
        setOpen={setOpen}
        onSubmit={form.handleSubmit(handleSubmit)}
      >
        <Form {...form}>
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <RequiredLabel>{t('prompt.field.name')}</RequiredLabel>
                <FormControl>
                  <Input placeholder={t('prompt.placeholder.name')} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </Form>
      </DialogComp>
    )
  }
)

PromptCopyDialog.displayName = 'PromptCopyDialog'

export default PromptCopyDialog
