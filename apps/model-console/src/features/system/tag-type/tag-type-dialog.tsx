import { forwardRef, useImperativeHandle, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
  FormRequiredLabel,
  Input,
  Textarea,
  FormLabel,
} from '@gce/ui'
import DialogComp from '@/components/common/dialog'
import { useToast } from '@/hooks/use-toast'
import {
  userTagTypeAddPost,
  userTagTypeByIdUpdatePost,
  type UserTagTypeCreateReqDTO,
} from '@/servers'

type TagTypeFormValues = UserTagTypeCreateReqDTO & { id?: string }

export type TagTypeDialogRef = {
  open: (initialValue?: TagTypeFormValues) => void
}

// 校验规则参考 tag-view-page，限制名称和描述长度
const buildFormSchema = (t: TFunction) => z.object({
  id: z.string().optional(),
  name: z
    .string()
    .trim()
    .min(1, t('tagType.validation.nameRequired'))
    .max(20, t('tagType.validation.maxChars20')),
  description: z.string().max(100, t('tagType.validation.maxChars100')).optional(),
})

interface TagTypeDialogProps {
  onSuccess?: () => void
}

const TagTypeDialog = forwardRef<TagTypeDialogRef, TagTypeDialogProps>(({ onSuccess }, ref) => {
  const { t } = useTranslation()
  const formSchema = useMemo(() => buildFormSchema(t), [t])
  const { message } = useToast()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [isEdit, setIsEdit] = useState(false)

  const form = useForm<TagTypeFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      id: '',
      name: '',
      description: '',
    },
  })

  // 通过 ref 暴露 open 方法，便于父组件控制弹窗与回填
  useImperativeHandle(ref, () => ({
    open(initialValue) {
      setIsEdit(Boolean(initialValue?.id))
      setOpen(true)
      form.reset({
        id: initialValue?.id,
        name: initialValue?.name ?? '',
        description: initialValue?.description ?? '',
      })
    },
  }), [form])

  const handleSubmit = async (values: TagTypeFormValues) => {
    setLoading(true)
    const payload = {
      name: values.name.trim(),
      description: values.description?.trim() || undefined,
    }

    const result = isEdit && values.id
      ? await userTagTypeByIdUpdatePost(values.id, { ...payload, id: values.id })
      : await userTagTypeAddPost(payload)

    setLoading(false)
    if (result.error) return

    message({
      variant: 'success',
      description: isEdit ? t('common.editSuccess') : t('common.createSuccess'),
    })
    setOpen(false)
    onSuccess?.()
  }

  return (
    <DialogComp
      className="max-h-[70vh] w-[520px]"
      title={isEdit ? t('tagType.dialog.editTitle') : t('tagType.dialog.createTitle')}
      open={open}
      setOpen={setOpen}
      loading={loading}
      onSubmit={form.handleSubmit(handleSubmit)}
    >
      <Form {...form}>
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormRequiredLabel>{t('tagType.fields.name')}</FormRequiredLabel>
              <FormControl>
                <Input placeholder={t('tagType.inputPlaceholder')} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-text-regular">
                {t('tagType.fields.descriptionOptional')}
              </FormLabel>
              <FormControl>
                <Textarea placeholder={t('tagType.inputPlaceholder')} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </Form>
    </DialogComp>
  )
})

export default TagTypeDialog
