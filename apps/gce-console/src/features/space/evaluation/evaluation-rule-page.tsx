import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import {
  Button,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
  Spinner,
  Textarea,
} from '@gce/ui'
import SectionTitle from '@gce/ui/custom/section-title'
import { z } from 'zod'
import BreadcrumbComp from '@/components/breadcrumb'
import FixedActionBar from '@/components/common/fixed-action-bar'
import { ViewLayout } from '@/components/layout/view-layout'
import RequiredLabel from '@/components/data-table/required-label'
import { useToast } from '@/hooks/use-toast'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { useAuth } from '@/context/auth-provider'
import EvaluationRuleDebugPreviewDialog from '@/features/space/evaluation/evaluation-rule-debug-preview-dialog'
import PromptOptimizeDialog from '@/features/space/resource/prompt/prompt-optimize-dialog'
import {
  evaluationEvaluationRuleCreatePost,
  evaluationEvaluationRuleDetailGet,
  evaluationEvaluationRuleUpdatePost,
  type EvaluationRuleDetailVO,
} from '@/servers'

const buildFormSchema = (t: TFunction) => z.object({
  ruleName: z
    .string()
    .trim()
    .min(1, t('ruleNameRequired'))
    .max(30, t('maxChars30')),
  description: z
    .string()
    .trim()
    .min(1, t('ruleDescriptionRequired'))
    .max(100, t('maxChars100'))
    .optional(),
  prompt: z.string().trim().min(1, t('rulePromptRequired')),
})

type RuleFormValues = z.infer<ReturnType<typeof buildFormSchema>>

export default function EvaluationRulePage() {
  const { toast } = useToast()
  const { t } = useTranslation('space')
  const { activeSpace } = useAuth()
  const formSchema = useMemo(() => buildFormSchema(t), [t])
  const navigate = useNavigate()
  const search = useSearch({ from: '/_authenticated/space/evaluation/rule/' })
  const actionType = search?.actionType ?? 'create'
  const id = search?.id
  const hasId = !!id
  const isViewMode = actionType === 'view' && hasId
  const isEditMode = actionType === 'edit' && hasId
  const isCreateMode = actionType === 'create' || !hasId
  const [submitLoading, setSubmitLoading] = useState(false)
  const [debugOpen, setDebugOpen] = useState(false)
  const [optimizeOpen, setOptimizeOpen] = useState(false)

  useEffect(() => {
    if (!isCreateMode && !hasId) {
      toast.error(t('ruleIdMissing'))
      navigate({
        to: '/space/evaluation',
        search: { type: 'rule' },
      })
    }
  }, [hasId, isCreateMode, navigate, toast])

  const form = useForm<RuleFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      ruleName: '',
      description: '',
      prompt: '',
    },
  })

  const { data: detailRes, isFetching: detailLoading } = useQuery({
    queryKey: ['evaluationRuleDetail', id],
    queryFn: () => evaluationEvaluationRuleDetailGet({ id: Number(id) }),
    enabled: !isCreateMode && !!id,
    gcTime: 0,
  })

  const detail = detailRes?.data as EvaluationRuleDetailVO | undefined

  useEffect(() => {
    if (detail) {
      form.reset({
        ruleName: detail.ruleName ?? '',
        description: detail.description ?? '',
        prompt: detail.prompt ?? '',
      })
    } else if (isCreateMode) {
      form.reset({
        ruleName: '',
        description: '',
        prompt: '',
      })
    }
  }, [detail, form, isCreateMode])

  useEffect(() => {
    if (detailRes?.error) {
      toast.error(t('fetchRuleDetailFailed'))
    }
  }, [detailRes?.error, toast])

  const pageTitle = useMemo(() => {
    if (isEditMode) return t('editEvaluationRule')
    if (isViewMode) return t('evaluationRuleDetail')
    return t('newEvaluationRule')
  }, [isEditMode, isViewMode, t])

  const onSubmit = async (values: RuleFormValues) => {
    if (isViewMode) return
    const payload = {
      ruleName: values.ruleName.trim(),
      description: (values.description ?? '').trim(),
      prompt: values.prompt.trim(),
    }

    setSubmitLoading(true)
    let res = null
    if (isEditMode) {
      const ruleId = Number(id)
      if (!ruleId || Number.isNaN(ruleId)) {
        toast.error(t('ruleIdMissing'))
        setSubmitLoading(false)
        return
      }
      res = await evaluationEvaluationRuleUpdatePost({ ...payload, id: ruleId })
    } else {
      const spaceId = activeSpace?.id
      if (!spaceId) {
        toast.error(t('evaluation.selectSpaceRequired'))
        setSubmitLoading(false)
        return
      }
      res = await evaluationEvaluationRuleCreatePost({
        evaluation_rule: payload,
        space_id: spaceId,
      })
    }

    setSubmitLoading(false)
    if (res?.error) return

    toast.success(isEditMode ? t('editSuccess') : t('createSuccess'))
    navigate({
      to: '/space/evaluation',
      search: { type: 'rule' },
    })
  }

  const breadcrumbList = [
    { name: t('evaluationApp'), to: '/space/evaluation?type=rule' },
    { name: pageTitle, to: '/space/evaluation/rule' },
  ]

  const disabled = isViewMode || detailLoading
  const formId = 'evaluation-rule-form'
  const promptValue = form.watch('prompt')

  return (
    <ViewLayout
      header={<BreadcrumbComp list={breadcrumbList} className="mb-4" />}
    >
      <div className="flex flex-col flex-1 min-h-0">
        <Form {...form}>
          <form
            id={formId}
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex-1 overflow-y-auto pb-24"
          >
            <SectionTitle title={t('ruleInfo')} />
            <FormField
              control={form.control}
              name="ruleName"
              render={({ field }) => (
                <FormItem className="mb-4 px-1">
                  <RequiredLabel>{t('ruleName')}</RequiredLabel>
                  <FormControl>
                    <Input placeholder={t('ruleNamePlaceholder')} disabled={disabled} {...field} showCount maxLength={20} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem className="mb-4 px-1">
                  <RequiredLabel>{t('ruleDescription')}</RequiredLabel>
                  <FormControl>
                    <Textarea placeholder={t('ruleDescriptionPlaceholder')} disabled={disabled} {...field} maxLength={100} showCount />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="prompt"
              render={({ field }) => (
                <FormItem className="mb-4 px-1">
                  <div className="flex items-center justify-between gap-2">
                    <RequiredLabel>{t('rulePrompt')}</RequiredLabel>
                    {
                      !isViewMode &&
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => setDebugOpen(true)}
                        >
                          {t('evaluation.debugPreview')}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => setOptimizeOpen(true)}
                          disabled={isViewMode || !(promptValue ?? '').trim()}
                        >
                          {t('evaluation.aiOptimize')}
                        </Button>
                      </div>
                    }
                  </div>
                  <FormControl>
                    <Textarea placeholder={t('rulePromptPlaceholder')} disabled={disabled} className="min-h-[160px]" {...field} maxLength={5000} showCount />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

          </form>
        </Form>

        {!isViewMode && (
          <FixedActionBar>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                navigate({
                  to: '/space/evaluation',
                  search: { type: 'rule' },
                })
              }
              disabled={submitLoading}
            >
              {t('cancel')}
            </Button>
            <Button size="sm" type="submit" form={formId} disabled={submitLoading || detailLoading}>
              {submitLoading && <Spinner />}
              {t('submit')}
            </Button>
          </FixedActionBar>
        )}

        <EvaluationRuleDebugPreviewDialog
          open={debugOpen}
          onOpenChange={setDebugOpen}
          prompt={promptValue ?? ''}
          onPromptChange={(value) => form.setValue('prompt', value, { shouldDirty: true, shouldValidate: true })}
          promptEditable={!isViewMode}
        />

        <PromptOptimizeDialog
          open={optimizeOpen}
          setOpen={setOptimizeOpen}
          prompt={promptValue ?? ''}
          type={1}
          onApply={(content) => {
            form.setValue('prompt', content, { shouldDirty: true, shouldValidate: true })
          }}
        />
      </div>
    </ViewLayout>
  )
}
