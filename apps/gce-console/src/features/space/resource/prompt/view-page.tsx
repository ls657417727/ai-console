import { useEffect, useMemo, useRef, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate, useSearch } from '@tanstack/react-router'
import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
  RadioGroup,
  RadioGroupItem,
  Spinner,
  Tabs,
  TabsContent,
} from '@gce/ui'
import SectionTitle from '@gce/ui/custom/section-title'
import { z } from 'zod'
import type { TFunction } from 'i18next'
import { Expand } from 'lucide-react'
import BreadcrumbComp from '@/components/breadcrumb'
import FixedActionBar from '@/components/common/fixed-action-bar'
import RequiredLabel from '@/components/data-table/required-label'
import { ViewLayout } from '@/components/layout/view-layout'
import { useToast } from '@/hooks/use-toast'
import { cn, copyText } from '@/lib/utils'
import {
  promptTemplateCreatePost,
  promptTemplateDetailGet,
  promptTemplateUpdatePost,
  type PromptTemplateDetailVO,
} from '@/servers'
import PromptOptimizeDialog from './prompt-optimize-dialog'
import MarkdownRender from '@/components/markdown/markdown-render'
import PromptVariableInput from './prompt-variable-input'
import { useTranslation } from 'react-i18next'

const CONTENT_LIMIT = 5000
const buildContentPlaceholder = (t: TFunction) => t('space:prompt.contentPlaceholder')

const buildFormSchema = (t: TFunction) => z.object({
  name: z
    .string()
    .trim()
    .min(1, t('space:prompt.nameRequired'))
    .max(100, t('space:maxChars100')),
  type: z
    .number()
    .refine((value) => value === 1 || value === 2, t('space:prompt.typeRequired')),
  content: z
    .string()
    .trim()
    .min(1, t('space:prompt.contentRequired'))
    .max(CONTENT_LIMIT, t('space:prompt.maxChars5000', { count: CONTENT_LIMIT })),
})

type FormValues = z.infer<ReturnType<typeof buildFormSchema>>

const buildTypeOptions = (t: TFunction) => [
  { label: t('space:prompt.type.text'), value: 1 },
  { label: t('space:prompt.type.image'), value: 2 },
]

export default function PromptViewPage() {
  const { toast } = useToast()
  const { t } = useTranslation('space')
  const formSchema = useMemo(() => buildFormSchema(t), [t])
  const typeOptions = useMemo(() => buildTypeOptions(t), [t])
  const contentPlaceholder = useMemo(() => buildContentPlaceholder(t), [t])
  const navigate = useNavigate()
  const search = useSearch({ from: '/_authenticated/space/resource/prompt/' })
  const actionType = search?.actionType ?? 'create'
  const id = search?.id
  const isEditMode = actionType === 'edit' && !!id
  const isCreateMode = !isEditMode

  const [submitLoading, setSubmitLoading] = useState(false)
  const [detailLoading, setDetailLoading] = useState(isEditMode)
  const [optimizeOpen, setOptimizeOpen] = useState(false)
  const [contentMode, setContentMode] = useState<'edit' | 'preview'>('edit')
  const [fullscreenOpen, setFullscreenOpen] = useState(false)
  const lastFetchedIdRef = useRef<string | null>(null)
  const overLimitRef = useRef(false)

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      type: 1,
      content: '',
    },
  })

  const contentValue = form.watch('content')
  const typeValue = form.watch('type')
  const hasContent = !!contentValue?.trim()
  const contentLength = contentValue?.length ?? 0
  const isContentOverflow = contentLength > CONTENT_LIMIT

  useEffect(() => {
    if (!isEditMode) return
    if (!id) {
      toast.error(t('prompt.missingTemplateId'))
      navigate({ to: '/space/resource', search: { type: 'prompt' } })
      return
    }
    if (lastFetchedIdRef.current === id) return
    lastFetchedIdRef.current = id
    const fetchDetail = async () => {
      setDetailLoading(true)
      const { data, error } = await promptTemplateDetailGet({ id: Number(id) })
      setDetailLoading(false)
      if (error) {
        toast.error(t('prompt.fetchDetailFailed'))
        navigate({ to: '/space/resource', search: { type: 'prompt' } })
        lastFetchedIdRef.current = null
        return
      }
      const detail = data as PromptTemplateDetailVO | undefined
      if (!detail) {
        toast.error(t('prompt.detailMissing'))
        navigate({ to: '/space/resource', search: { type: 'prompt' } })
        lastFetchedIdRef.current = null
        return
      }
      form.reset({
        name: detail.name ?? '',
        type: detail.type ?? 1,
        content: detail.content ?? '',
      })
    }
    fetchDetail()
  }, [form, id, isEditMode, navigate, toast])

  useEffect(() => {
    if (!isCreateMode) return
    form.reset({ name: '', type: 1, content: '' })
  }, [form, isCreateMode])

  const pageTitle = useMemo(
    () => (isEditMode ? t('prompt.editTitle') : t('prompt.createTitle')),
    [isEditMode, t]
  )

  const handleCopyPrompt = async () => {
    if (!hasContent) return
    const ok = await copyText(contentValue.trim())
    if (ok) {
      toast.success(t('prompt.copySuccess'))
    } else {
      toast.error(t('prompt.copyFailed'))
    }
  }

  const setContentValue = (nextValue: string, toastOnOverflow = true) => {
    const normalized = nextValue ?? ''
    const isOver = normalized.length > CONTENT_LIMIT
    if (toastOnOverflow && isOver && !overLimitRef.current) {
      toast.error(t('prompt.maxChars5000', { count: CONTENT_LIMIT }))
    }
    overLimitRef.current = isOver
    form.setValue('content', normalized, { shouldDirty: true, shouldValidate: true })
  }

  const onSubmit = async (values: FormValues) => {
    if (values.content.length > CONTENT_LIMIT) {
      toast.error(t('prompt.maxChars5000', { count: CONTENT_LIMIT }))
      return
    }
    const payload = {
      name: values.name.trim(),
      content: values.content.trim(),
      type: Number(values.type),
    }

    setSubmitLoading(true)
    let res
    if (isEditMode) {
      const templateId = Number(id)
      if (!templateId || Number.isNaN(templateId)) {
        toast.error(t('prompt.missingTemplateId'))
        setSubmitLoading(false)
        return
      }
      const updatePayload = {
        id: templateId,
        name: payload.name,
        content: payload.content,
        type: payload.type,
      }
      res = await promptTemplateUpdatePost(updatePayload)
    } else {
      res = await promptTemplateCreatePost(payload)
    }
    setSubmitLoading(false)
    if (res?.error) return

    toast.success(isEditMode ? t('editSuccess') : t('createSuccess'))
    navigate({ to: '/space/resource', search: { type: 'prompt' } })
  }

  const breadcrumbList = [
    { name: t('resourceLibrary'), to: '/space/resource?type=prompt' },
    { name: pageTitle, to: '/space/resource/prompt' },
  ]

  const disabled = detailLoading || submitLoading
  const formId = 'prompt-form'

  const renderEditor = (
    value: string,
    onBlur?: () => void,
    className?: string,
    editorClassName?: string
  ) => (
    <PromptVariableInput
      value={value}
      onChange={(nextValue) => setContentValue(nextValue)}
      placeholder={contentPlaceholder}
      disabled={disabled}
      onBlur={onBlur}
      className={cn(className)}
      editorClassName={cn('h-[300px] whitespace-pre-wrap', editorClassName)}
    />
  )

  return (
    <ViewLayout header={<BreadcrumbComp list={breadcrumbList} className="mb-6" />}>
      <Form {...form}>
        <form
          id={formId}
          onSubmit={form.handleSubmit(onSubmit)}
          className="pb-24"
        >
          <SectionTitle title={t('prompt.section.basicInfo')} />
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem className="mb-4">
                <RequiredLabel>{t('prompt.field.name')}</RequiredLabel>
                <FormControl>
                  <Input placeholder={t('prompt.placeholder.name')} disabled={disabled} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormItem className="mb-4">
            <RequiredLabel>{t('prompt.field.type')}</RequiredLabel>
            <Controller
              control={form.control}
              name="type"
              render={({ field }) => (
                <RadioGroup
                  className="flex gap-4"
                  value={String(field.value)}
                  onValueChange={(value) => field.onChange(Number(value))}
                  disabled={disabled}
                >
                  {typeOptions.map((item) => (
                    <label key={item.value} className="flex flex-1 items-center gap-2 p-4 bg-layout rounded-xl">
                      <RadioGroupItem value={String(item.value)} id={`type-${item.value}`} />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </RadioGroup>
              )}
            />
          </FormItem>

          <FormField
            control={form.control}
            name="content"
            render={({ field }) => (
              <FormItem className="mb-4">
                <div className="flex items-center justify-between">
                  <RequiredLabel>{t('prompt.field.content')}</RequiredLabel>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={handleCopyPrompt}
                      disabled={!hasContent || disabled}
                    >
                      {t('prompt.copyFullPrompt')}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setOptimizeOpen(true)}
                      disabled={!hasContent || disabled}
                    >
                      {t('prompt.optimizePrompt')}
                    </Button>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="outline"
                      onClick={() => setFullscreenOpen(true)}
                      disabled={disabled}
                      aria-label={t('prompt.fullscreenEdit')}
                      title={t('prompt.fullscreenEdit')}
                    >
                      <Expand className="size-4" />
                    </Button>
                  </div>
                </div>
                <Tabs value={contentMode} onValueChange={(value) => setContentMode(value as 'edit' | 'preview')} className='relative'>
                  <TabsContent value="edit">
                    <FormControl>
                      {renderEditor(field.value ?? '', field.onBlur)}
                    </FormControl>
                  </TabsContent>
                  <TabsContent value="preview">
                    {hasContent ? (
                      <div className="min-h-[200px] rounded-sm border bg-background px-3 py-2">
                        <MarkdownRender content={contentValue ?? ''} />
                      </div>
                    ) : (
                      <div className="min-h-[200px] rounded-sm border bg-background px-3 py-2 text-sm text-muted-foreground">
                        {t('prompt.emptyState')}
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
                <FormMessage />
                <FormLabel
                  className={cn(
                    'text-xs text-muted-foreground text-right w-full block',
                    isContentOverflow && 'text-error'
                  )}
                >
                  {contentLength}/{CONTENT_LIMIT}
                </FormLabel>
              </FormItem>
            )}
          />

          {detailLoading && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Spinner className="h-4 w-4" />
              <span>{t('prompt.detailLoading')}</span>
            </div>
          )}
        </form>
      </Form>

      <FixedActionBar>
        <Button
          size="sm"
          variant="outline"
          onClick={() => navigate({ to: '/space/resource', search: { type: 'prompt' } })}
          disabled={submitLoading}
        >
          {t('cancel')}
        </Button>
        <Button
          size="sm"
          type="submit"
          form={formId}
          disabled={submitLoading || detailLoading || isContentOverflow}
        >
          {submitLoading && <Spinner className="mr-1" />}
          {t('submit')}
        </Button>
      </FixedActionBar>

      <Dialog open={fullscreenOpen} onOpenChange={setFullscreenOpen}>
        <DialogContent className="max-w-[96vw] h-[90vh] p-6 flex flex-col">
          <DialogHeader>
            <DialogTitle>{t('prompt.editContentTitle')}</DialogTitle>
          </DialogHeader>
          <div className="flex-1 min-h-0">
            {renderEditor(contentValue ?? '', undefined, 'h-full min-h-0', 'h-full min-h-0')}
          </div>
        </DialogContent>
      </Dialog>

      <PromptOptimizeDialog
        open={optimizeOpen}
        setOpen={setOptimizeOpen}
        prompt={contentValue ?? ''}
        type={Number(typeValue || 1)}
        onApply={(content) => {
          setContentValue(content)
          setContentMode('edit')
        }}
      />
    </ViewLayout>
  )
}
