import { forwardRef, useImperativeHandle, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Form, FormControl, FormField, FormItem, FormMessage, Input, Textarea } from '@gce/ui'
import DialogComp from '@/components/common/dialog'
import RequiredLabel from '@/components/data-table/required-label'
import { useToast } from '@/hooks/use-toast'
import {
  evaluationEvaluationVersionDatasetCreatePost,
  evaluationEvaluationVersionDatasetUpdatePost,
  type EvaluationVersionDatasetPageVO,
} from '@/servers'

const buildFormSchema = (t: TFunction) =>
  z.object({
    input: z.string().trim().min(1, t('evaluation.dataset.inputRequired')),
    output: z.string().trim().min(1, t('evaluation.dataset.outputRequired')),
  })

type FormValues = z.infer<ReturnType<typeof buildFormSchema>>
type OpenPayload = { datasetId: number; record?: EvaluationVersionDatasetPageVO }

const VersionDataEditDialog = forwardRef<{ open: (payload: OpenPayload) => void }, { onSuccess?: () => void }>(
  ({ onSuccess }, ref) => {
    const { message } = useToast()
  const { t } = useTranslation('space')
  const formSchema = useMemo(() => buildFormSchema(t), [t])
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [datasetId, setDatasetId] = useState<number>()
    const [recordId, setRecordId] = useState<number | undefined>()

    const form = useForm<FormValues>({
      resolver: zodResolver(formSchema),
      defaultValues: { input: '', output: '' },
    })

    useImperativeHandle(ref, () => ({
      open: (payload: OpenPayload) => {
        setDatasetId(payload.datasetId)
        setRecordId(payload.record?.id)
        form.reset({
          input: payload.record?.input || '',
          output: payload.record?.output || '',
        })
        setOpen(true)
      },
    }))

    const handleSubmit = async (values: FormValues) => {
      if (!datasetId) return
      setLoading(true)
      const { error } = recordId
        ? await evaluationEvaluationVersionDatasetUpdatePost({
          id: recordId,
          input: values.input.trim(),
          output: values.output.trim(),
        })
        : await evaluationEvaluationVersionDatasetCreatePost({
          datasetId,
          input: values.input.trim(),
          output: values.output.trim(),
        })
      setLoading(false)
      if (error) return
      message({
        variant: 'success',
        description: recordId ? t('evaluation.dataset.editSuccess') : t('evaluation.dataset.createSuccess'),
      })
      setOpen(false)
      onSuccess?.()
    }

    return (
      <DialogComp
        title={recordId ? t('evaluation.dataset.editTitle') : t('evaluation.dataset.createTitle')}
        className="w-[520px]"
        open={open}
        setOpen={setOpen}
        loading={loading}
        onSubmit={form.handleSubmit(handleSubmit)}
      >
        <Form {...form}>
          <FormField
            control={form.control}
            name="input"
            render={({ field }) => (
              <FormItem>
                <RequiredLabel>{t('evaluation.dataset.inputLabel')}</RequiredLabel>
                <FormControl>
                  <Textarea placeholder={t('evaluation.dataset.inputPlaceholder')} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="output"
            render={({ field }) => (
              <FormItem className="mt-4">
                <RequiredLabel>{t('evaluation.dataset.outputLabel')}</RequiredLabel>
                <FormControl>
                  <Textarea placeholder={t('evaluation.dataset.outputPlaceholder')} {...field} />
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

export default VersionDataEditDialog
