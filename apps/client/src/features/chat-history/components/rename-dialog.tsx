import { useEffect, useMemo, useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
  FormRequiredLabel,
  Input as InputText,
  Textarea,
} from '@gce/ui'
import { useTranslation } from 'react-i18next'
import DialogComp from '@/components/common/dialog'
import { useToast } from '@/hooks/use-toast'
import { renameWorkspaceConversation } from '@/features/workspace/api'
import type { WorkspaceConversation } from '@/features/workspace/types'

type RenameDialogProps = {
  open: boolean
  setOpen: (open: boolean) => void
  conversation: WorkspaceConversation | null
  onRenamed?: (payload: { conversationId: string; title: string }) => void
}

export default function RenameDialog({
  open,
  setOpen,
  conversation,
  onRenamed,
}: RenameDialogProps) {
  const { t } = useTranslation()
  const { message } = useToast()
  const [submitting, setSubmitting] = useState(false)

  const requiredMessage = t('page.history.toast.titleRequired')
  const maxLengthMessage = t('page.history.validation.maxChars15')

  const formSchema = useMemo(
    () =>
      z.object({
        title: z
          .string()
          .trim()
          .min(1, { message: requiredMessage })
          .max(15, { message: maxLengthMessage }),
      }),
    [maxLengthMessage, requiredMessage]
  )

  type RenameFormValues = z.infer<typeof formSchema>

  const form = useForm<RenameFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: conversation?.title ?? '',
    },
    mode: 'onChange',
  })

  useEffect(() => {
    if (!open) return
    form.reset({ title: conversation?.title ?? '' })
  }, [conversation?.title, form, open])

  const handleSubmit = async (values: RenameFormValues) => {
    if (!conversation) return

    const nextTitle = values.title.trim()
    if (nextTitle === conversation.title) {
      setOpen(false)
      return
    }

    setSubmitting(true)
    const success = await renameWorkspaceConversation(
      conversation.conversationId,
      nextTitle
    )
    if (success) {
      onRenamed?.({
        conversationId: conversation.conversationId,
        title: nextTitle,
      })
      message({
        variant: 'success',
        description: t('page.history.toast.renameSuccess'),
      })
      setOpen(false)
    } else {
      message({
        variant: 'error',
        description: t('page.history.toast.renameFailed'),
      })
    }
    setSubmitting(false)
  }

  return (
    <DialogComp
      open={open}
      setOpen={(nextOpen) => {
        if (submitting && !nextOpen) return
        setOpen(nextOpen)
      }}
      title={t('page.history.dialog.editTitle')}
      className='sm:w-[440px]'
      loading={submitting}
      onSubmit={form.handleSubmit(handleSubmit)}
    >
      <Form {...form}>
        <form className='' onSubmit={form.handleSubmit(handleSubmit)}>
          <FormField
            control={form.control}
            name='title'
            render={({ field }) => (
              <FormItem>
                <FormRequiredLabel>{t('page.system.menu.name1')}</FormRequiredLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    value={field.value ?? ''}
                    placeholder={t('page.history.inputPlaceholder')}
                    disabled={submitting}
                    maxLength={15}
                    rows={4}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </form>
      </Form>
    </DialogComp>
  )
}
