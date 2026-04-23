import { useEffect, useMemo, useRef, useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate, useSearch } from '@tanstack/react-router'
import {
  externalDatabaseByDbIdGet,
  externalDatabaseCreatePost,
  externalDatabaseTestConnectionPost,
  externalDatabaseUpdateByDbIdPost,
} from '@/servers'
import type {
  ExternalDatabaseType,
  GetExternalDatabaseDetail,
} from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import {
  Button,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Textarea,
  ScrollArea,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  Spinner,
} from '@gce/ui'
import { Check, CheckCircle2, Database, XCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/auth-provider'
import { useToast } from '@/hooks/use-toast'
import { resolveDatabaseIconSrc } from '@/utils/database-icons'
import BreadcrumbComp from '@/components/breadcrumb'
import DialogComp from '@/components/common/dialog'
import { ViewLayout } from '@/components/layout/view-layout'
import ConfigurableForm from './configurable-form'
import {
  DB_TYPE_META,
  DB_TYPE_PARAMS,
  DB_TYPE_ORDER,
  type DBTypeId,
} from './constants'
import type { ConfigurableParam } from './types'
import FixedActionBar from '@/components/common/fixed-action-bar'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'

function buildSchema(params: ConfigurableParam[], t: (key: string) => string) {
  const shape: Record<string, z.ZodTypeAny> = {
    db_type: z.string(),
  }
  for (const param of params) {
    if (param.param_type === 'int') {
      shape[param.param_name] = param.required
        ? z.coerce.number({ error: t('missingRequiredParams') })
        : z.coerce.number().optional()
    } else if (param.param_type === 'boolean') {
      shape[param.param_name] = z.boolean().optional()
    } else {
      shape[param.param_name] = param.required
        ? z.string().min(1, t('missingRequiredParams'))
        : z.string().optional()
    }
  }
  shape.description = z.string().optional()
  return z.object(shape)
}

function buildDefaults(selectedDb: DBTypeId, params: ConfigurableParam[]) {
  const values: Record<string, unknown> = {
    db_type: DB_TYPE_META[selectedDb].label,
    description: '',
  }
  for (const param of params) {
    if (param.default_value !== undefined) {
      values[param.param_name] = param.default_value
    } else if (param.param_type === 'boolean') {
      values[param.param_name] = false
    } else {
      values[param.param_name] = ''
    }
  }
  return values
}

export default function DatabaseCreatePage() {
  const navigate = useNavigate()
  const search = useSearch({
    from: '/_authenticated/space/resource/database/create',
  })
  const { t } = useTranslation('space')
  const { activeSpace } = useAuth()
  const { toast } = useToast()
  const dbId = search.dbId ?? 0
  const isEditMode = Boolean(dbId)

  const [step, setStep] = useState<1 | 2>(1)
  const [selectedDb, setSelectedDb] = useState<DBTypeId>('postgresql')
  const [showTestModal, setShowTestModal] = useState(false)
  const [testLoading, setTestLoading] = useState(false)
  const [testResult, setTestResult] = useState<{
    success: boolean
    errorMessage?: string
  } | null>(null)
  const [submitLoading, setSubmitLoading] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [currentDetail, setCurrentDetail] = useState<GetExternalDatabaseDetail | null>(null)

  const currentParams = useMemo(() => DB_TYPE_PARAMS[selectedDb], [selectedDb])
  const formSchema = useMemo(
    () => buildSchema(currentParams, t),
    [currentParams, t]
  )
  const defaultValues = useMemo(
    () => buildDefaults(selectedDb, currentParams),
    [selectedDb, currentParams]
  )

  // Ref keeps the resolver always using the latest schema
  const schemaRef = useRef(formSchema)
  schemaRef.current = formSchema

  const form = useForm<Record<string, unknown>>({
    resolver: async (values, context, options) =>
      zodResolver(schemaRef.current)(
        values as never,
        context as never,
        options as never
      ),
    defaultValues,
  })

  /** 编辑态加载数据库详情并回填表单 */
  const fetchExternalDatabaseDetail = async () => {
    if (!activeSpace?.id || !dbId) return
    setDetailLoading(true)
    const { data, error } = await externalDatabaseByDbIdGet(dbId, {
      space_id: activeSpace.id,
    })
    setDetailLoading(false)
    if (error || !data) return

    const nextDbType =
      data.dbType in DB_TYPE_PARAMS
        ? (data.dbType as DBTypeId)
        : 'postgresql'
    const nextParams = DB_TYPE_PARAMS[nextDbType]
    setCurrentDetail(data)
    setSelectedDb(nextDbType)
    setStep(2)

    form.reset({
      ...buildDefaults(nextDbType, nextParams),
      db_type: DB_TYPE_META[nextDbType]?.label || data.dbType,
      host: data.host || '',
      port: data.port,
      user: data.username || '',
      password: data.password || '',
      database: data.databaseName || '',
      service_name: data.serviceName || '',
      description: data.description || '',
    })
  }

  useEffect(() => {
    if (!isEditMode) return
    fetchExternalDatabaseDetail()
  }, [dbId, activeSpace?.id])

  const handleBack = () => {
    if (window.history.state && window.history.state.idx > 0) {
      window.history.back()
    } else {
      navigate({ to: '/space/resource', search: { type: 'database', tab: 'direct' } })
    }
  }

  const handleNext = () => {
    if (isEditMode) {
      setStep(2)
      return
    }
    form.reset(buildDefaults(selectedDb, DB_TYPE_PARAMS[selectedDb]))
    setStep(2)
  }

  const handlePrev = () => {
    setStep(1)
  }

  const buildConnectionParam = (values: Record<string, unknown>) => {
    return {
      name:
        currentDetail?.name || (values.host as string) || selectedDb,
      description: (values.description as string) || undefined,
      dbType: selectedDb as ExternalDatabaseType,
      host: (values.host as string) || '',
      port: Number(values.port) || 0,
      username: (values.user as string) || '',
      password: (values.password as string) || '',
      databaseName: (values.database as string) || undefined,
      serviceName: (values.service_name as string) || undefined,
      dbId: isEditMode ? dbId : undefined,
    }
  }

  const handleTestConnection = async () => {
    const requiredFields = currentParams
      .filter((p) => p.required)
      .map((p) => p.param_name)
    const valid = await form.trigger(requiredFields)
    if (!valid) return
    setTestResult(null)
    setShowTestModal(true)
    setTestLoading(true)
    const values = form.getValues()
    const param = buildConnectionParam(values)
    const { data, error } = await externalDatabaseTestConnectionPost(param)
    setTestLoading(false)
    if (error) {
      setTestResult({ success: false, errorMessage: t('testConnectionFailed') })
      return
    }
    setTestResult({
      success: Boolean(data?.success),
      errorMessage: data?.errorMessage || undefined,
    })
  }

  const onSubmit = async (values: Record<string, unknown>) => {
    if (!activeSpace?.id) return
    setSubmitLoading(true)
    const param = buildConnectionParam(values)
    console.log('params', param)
    const { error } = isEditMode
      ? await externalDatabaseUpdateByDbIdPost(dbId, {
        param,
        space_id: activeSpace.id as number,
      })
      : await externalDatabaseCreatePost({
        param,
        space_id: activeSpace.id as number,
      })
    setSubmitLoading(false)
    if (!error) {
      toast.success(t(isEditMode ? 'editSuccess' : 'createSuccess'))
      handleBack()
    }
  }
  if (!activeSpace) return <SelectSpacePlaceholder />
  return (
    <ViewLayout
      scrollable={false}
      header={
        <BreadcrumbComp
          list={[
            {
              name: t('resourceTabs.database'),
              to: '/space/resource?type=database',
            },
            {
              name: t(isEditMode ? 'common.edit' : 'newDatabase'),
              to: '/space/resource/database/create',
            },
          ]}
          className=''
          onBack={handleBack}
        />
      }
    >
      <div className='flex h-full min-h-0 flex-1 flex-col overflow-hidden rounded-[8px] bg-background dark:bg-background'>
        <Spinner
          className={`absolute top-4 right-4 z-10 h-4 w-4 ${detailLoading ? 'opacity-100' : 'opacity-0'}`}
        />
        {/* Stepper Header */}
        <div className='my-[32px] flex w-full shrink-0 items-center justify-center'>
          <div className='flex items-center gap-2'>
            <div
              className={`flex h-[24px] w-[24px] items-center justify-center rounded-full border font-medium ${step === 2 ? 'border-primary text-primary bg-background dark:bg-background' : 'border-primary bg-primary text-[14px] text-white'}`}
            >
              {step === 2 ? <Check className='size-4 stroke-[3]' /> : '1'}
            </div>
            <span
              className={`text-[16px] font-medium ${step === 2 ? 'text-[#5f6873] dark:text-text-regular' : 'text-[#22262b] dark:text-text-primary'}`}
            >
              {t('selectDbType')}
            </span>
          </div>
          <div
            className={`mx-4 h-[1px] w-[180px] transition-colors ${step === 2 ? 'bg-primary' : 'bg-[#e1e3ef] dark:bg-b1'}`}
          />
          <div
            className={`flex items-center gap-2 ${step === 2 ? 'opacity-100' : 'opacity-50'}`}
          >
            <div
              className={`flex h-[24px] w-[24px] items-center justify-center rounded-full text-[14px] font-medium ${step === 2 ? 'bg-primary text-white' : 'bg-[#c9cdd4] text-white'}`}
            >
              2
            </div>
            <span
              className={`text-[16px] font-medium ${step === 2 ? 'text-[#22262b] dark:text-text-primary' : 'text-[#5f6873] dark:text-text-regular'}`}
            >
              {t('fillDbConnection')}
            </span>
          </div>
        </div>

        {/* Dynamic Content Area */}
        {step === 1 ? (
          <div className='w-full flex-1 overflow-y-auto pb-[32px]'>
            <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'>
              {DB_TYPE_ORDER.map((dbId) => {
                const meta = DB_TYPE_META[dbId]
                const isSelected = selectedDb === dbId
                const iconSrc = resolveDatabaseIconSrc(dbId)
                return (
                  <div
                    key={dbId}
                    onClick={() => setSelectedDb(dbId)}
                    className={`relative box-border flex h-[140px] w-full cursor-pointer flex-col gap-[12px] rounded-[8px] border px-[20px] py-[16px] transition-all duration-200 ${isSelected
                      ? 'border-primary bg-[#f0f6ff] dark:bg-layout shadow-[0_4px_12px_rgba(22,93,255,0.08)] dark:bg-[linear-gradient(180deg,var(--layout)_0%,var(--background)_100%)]'
                      : 'border-[#e1e3ef] bg-background hover:border-[#9091FF] hover:shadow-[0_2px_12px_0_rgba(27,77,187,0.16)] dark:border-b1 dark:bg-background dark:hover:bg-[linear-gradient(180deg,var(--layout)_0%,var(--background)_100%)]'
                      } `}
                  >
                    <div className='flex items-center gap-3'>
                      <div className='flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-full border border-[#f2f3f5] bg-background dark:border-b1 dark:bg-layout'>
                        {meta.icon ? (
                          <img
                            src={meta.icon}
                            alt={meta.label}
                            className='size-9 object-cover'
                          />
                        ) : (
                          <Database
                            className='size-5'
                            style={{ color: meta.color }}
                          />
                        )}
                      </div>
                      <span className='truncate text-[16px] font-medium text-[#22262b] dark:text-text-primary'>
                        {meta.label}
                      </span>
                    </div>

                    <p className='line-clamp-3 text-[13px] leading-[20px] text-[#5f6873] dark:text-text-regular'>
                      {t(meta.desc)}
                    </p>

                    {isSelected && (
                      <div className='pointer-events-none absolute top-0 right-0 h-[40px] w-[40px] overflow-hidden'>
                        <div className='bg-primary absolute top-[-20px] right-[-20px] h-[40px] w-[40px] rotate-45' />
                        <Check
                          className='absolute top-[4px] right-[4px] z-10 size-3 text-white'
                          strokeWidth={4}
                        />
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        ) : (
          <ScrollArea className='min-h-0 flex-1'>
            <div className='w-full pb-[32px]'>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)}>
                  {/* DB type display - full width */}
                  <div className=''>
                    <FormField
                      control={form.control}
                      name='db_type'
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className=''>
                            <span className='mr-1 text-error'>*</span>
                            {t('dbTypeLabel')}
                          </FormLabel>
                          <div className='relative'>
                            <FormControl>
                              <Select
                                disabled
                                value={field.value as string}
                                onValueChange={field.onChange}
                              >
                                <SelectTrigger className='w-full'>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value={field.value as string}>
                                    {field.value as string}
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                            </FormControl>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Dynamic parameters */}
                  <ConfigurableForm
                    parameters={currentParams}
                    form={form as never}
                  />

                  {/* Description - full width */}
                  <div className=''>
                    <FormField
                      control={form.control}
                      name='description'
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className=''>
                            {t('description')}
                          </FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder={t('connectionDescPlaceholder')}
                              className='h-[100px]'
                              value={(field.value as string) ?? ''}
                              onChange={field.onChange}
                              onBlur={field.onBlur}
                              ref={field.ref}
                              name={field.name}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </form>
              </Form>
            </div>
          </ScrollArea>
        )}

        {/* Footer Actions */}
        <FixedActionBar className='gap-3 rounded-b-[8px] border-t border-[#e1e3ef] bg-background px-8 dark:border-b1 dark:bg-background'>
          <Button
            variant='outline'
            onClick={handleBack}
            className='min-w-[80px]'
          >
            {t('common.cancel')}
          </Button>

          {step === 1 ? (
            <Button className='min-w-[80px]' onClick={handleNext}>
              {t('common.nextStep')}
            </Button>
          ) : (
            <>
              {!isEditMode && (
                <Button
                  variant='outline'
                  onClick={handlePrev}
                  className='min-w-[80px]'
                >
                  {t('common.preStep')}
                </Button>
              )}
              <Button
                variant='outline'
                onClick={handleTestConnection}
                className='min-w-[80px]'
              >
                {t('testConnection')}
              </Button>
              <Button
                className='min-w-[80px]'
                disabled={submitLoading}
                onClick={form.handleSubmit(onSubmit)}
              >
                {submitLoading && <Spinner className='mr-1 h-4 w-4' />}
                {t('common.save')}
              </Button>
            </>
          )}
        </FixedActionBar>
      </div>

      {/* Connection Test Modal */}
      <DialogComp
        open={showTestModal}
        setOpen={(open) => {
          setShowTestModal(open)
          if (!open) setTestResult(null)
        }}
        title={t('testConnection')}
        footer={false}
        className='w-full max-w-[700px]'
      >
        <div className='flex flex-col items-center gap-4 p-6'>
          {testLoading && (
            <>
              <Spinner className='h-8 w-8' />
              <span className='text-[#5f6873] dark:text-text-regular'>{t('testConnection')}...</span>
            </>
          )}
          {!testLoading && testResult?.success && (
            <>
              <CheckCircle2 className='h-10 w-10 text-green-500' />
              <span className='text-[16px] font-medium text-green-600 dark:text-text-primary'>
                {t('testConnectionSuccess')}
              </span>
            </>
          )}
          {!testLoading && testResult && !testResult.success && (
            <>
              <XCircle className='h-10 w-10 text-red-500' />
              <span className='text-[16px] font-medium text-red-600 dark:text-text-primary'>
                {t('testConnectionFailed')}
              </span>
              {testResult.errorMessage && (
                <p className='max-w-full break-all text-[14px] text-[#5f6873] dark:text-text-regular'>
                  {testResult.errorMessage}
                </p>
              )}
            </>
          )}
        </div>
      </DialogComp>
    </ViewLayout>
  )
}
