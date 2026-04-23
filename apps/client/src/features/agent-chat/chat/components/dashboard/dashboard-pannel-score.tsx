import { useEffect, useMemo } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormRequiredLabel,
} from '@gce/ui/components/form'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@gce/ui/components/select'
import { Textarea } from '@gce/ui/components/textarea'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import DialogComp from '@/components/common/dialog'
import RatingStars from '@/components/common/rating-stars'
import { useRequest } from '@/hooks/use-request'
import { useToast } from '@/hooks/use-toast'
import SelectComp from '@/components/select/select'

const DESCRIPTION_MAX_LENGTH = 200

export type DashboardPannelScorePayload = {
  category: string
  score: number
  description?: string
}

type DashboardPannelScoreProps = {
  open: boolean
  setOpen: (open: boolean) => void
  title?: string
  categoryOptions?: Array<{ label: string; value: string }>
  defaultValues?: Partial<DashboardPannelScorePayload>
  onSubmitted?: (payload: DashboardPannelScorePayload) => void
}

const DEFAULT_FORM_VALUES: DashboardPannelScorePayload = {
  category: '',
  score: 0,
  description: '',
}

const submitDashboardPannelScoreMock = async (
  payload: DashboardPannelScorePayload
): Promise<{ data: DashboardPannelScorePayload }> => {
  await new Promise((resolve) => {
    window.setTimeout(resolve, 600)
  })
  return { data: payload }
}

function createDashboardPannelScoreSchema(t: TFunction) {
  return z.object({
    category: z.string().trim().min(1, {
      message: t('page.agent.dashboard.score.categoryPlaceholder'),
    }),
    score: z.number().min(1, {
      message: t('page.agent.dashboard.score.scoreRequired'),
    }),
    description: z
      .string()
      .max(DESCRIPTION_MAX_LENGTH, {
        message: t('page.agent.dashboard.score.descriptionTooLong', {
          count: DESCRIPTION_MAX_LENGTH,
        }),
      })
      .optional()
      .or(z.literal('')),
  })
}

export default function DashboardPannelScore({
  open,
  setOpen,
  title,
  categoryOptions,
  defaultValues,
  onSubmitted,
}: DashboardPannelScoreProps) {
  const { t } = useTranslation()
  const { message } = useToast()
  const resolvedTitle = title ?? t('page.agent.dashboard.score.title')
  const resolvedCategoryOptions = useMemo(
    () =>
      categoryOptions ?? [
        {
          label: t('page.agent.dashboard.score.categories.accuracy'),
          value: 'accuracy',
        },
        {
          label: t('page.agent.dashboard.score.categories.chartReadability'),
          value: 'chart_readability',
        },
        {
          label: t('page.agent.dashboard.score.categories.sqlQuality'),
          value: 'sql_quality',
        },
        {
          label: t('page.agent.dashboard.score.categories.other'),
          value: 'other',
        },
      ],
    [categoryOptions, t]
  )
  const formSchema = useMemo(
    () => createDashboardPannelScoreSchema(t),
    [t]
  )

  type DashboardPannelScoreFormValues = z.infer<typeof formSchema>

  const form = useForm<DashboardPannelScoreFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      ...DEFAULT_FORM_VALUES,
      ...defaultValues,
    },
    mode: 'onChange',
  })

  const { loading, getData } = useRequest({
    api: submitDashboardPannelScoreMock,
    immediate: false,
  })

  useEffect(() => {
    if (!open) return
    form.reset({
      ...DEFAULT_FORM_VALUES,
      ...defaultValues,
    })
  }, [defaultValues, form, open])

  const descriptionLength = form.watch('description')?.length ?? 0

  const handleSubmit = async (values: DashboardPannelScoreFormValues) => {
    const payload: DashboardPannelScorePayload = {
      category: values.category,
      score: values.score,
      description: values.description?.trim() || '',
    }

    try {
      await getData(payload)
      message({
        variant: 'success',
        description: t('page.agent.dashboard.score.submitSuccess'),
      })
      onSubmitted?.(payload)
      setOpen(false)
    } catch {
      message({
        variant: 'error',
        description: t('page.agent.dashboard.score.submitFailed'),
      })
    }
  }

  return (
    <DialogComp
      open={open}
      setOpen={(nextOpen) => {
        if (loading && !nextOpen) return
        setOpen(nextOpen)
      }}
      title={resolvedTitle}
      className='sm:w-[600px]'
      loading={loading}
      onSubmit={form.handleSubmit(handleSubmit)}
    >
      <Form {...form}>
        <form className='space-y-6' onSubmit={form.handleSubmit(handleSubmit)}>
          <FormField
            control={form.control}
            name='category'
            render={({ field }) => (
              <FormItem>
                <FormRequiredLabel className=''>
                  {t('page.agent.dashboard.score.categoryLabel')}
                </FormRequiredLabel>
                <FormControl>
                  <SelectComp
                    value={field.value || undefined}
                    onValueChange={field.onChange}
                    options={resolvedCategoryOptions}
                  ></SelectComp>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='score'
            render={({ field }) => (
              <FormItem>
                <FormRequiredLabel className=''>
                  {t('page.agent.dashboard.score.scoreLabel')}
                </FormRequiredLabel>
                <FormControl>
                  <div className=''>
                    <RatingStars
                      value={field.value}
                      onChange={(nextValue) => {
                        field.onChange(nextValue)
                      }}
                    />
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='description'
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('page.agent.dashboard.score.descriptionLabel')}
                </FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    showCount
                    value={field.value ?? ''}
                    maxLength={DESCRIPTION_MAX_LENGTH}
                    placeholder={t(
                      'page.agent.dashboard.score.descriptionPlaceholder'
                    )}
                    rows={5}
                    className='max-h-30'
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
