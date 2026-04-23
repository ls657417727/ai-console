import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import {
  datasetTreeGet,
  modelEvaluationTaskAddPost,
  modelEvaluationTaskDetailGet,
  modelEvaluationTaskUpdatePost,
  modelPageGeneralGet,
  type DatasetTreeVO,
} from '@/servers'
import { Button, Input, SelectItem, Textarea } from '@gce/ui'
import SectionTitle from '@gce/ui/custom/section-title'
import { Plus, RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import evalCardImg from '@/assets/imgs/model-evaluation/card-icon.png'
import { useAuth } from '@/context/auth-provider'
import { useToast } from '@/hooks/use-toast'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import { Form, FormItem, type FormInstance } from '@/components/form'
import { ViewLayout } from '@/components/layout/view-layout'
import SearchScrollSelect from '@/components/select/search-scroll-select'
import SelectComp from '@/components/select/select'
import SubBack from '@/components/sub-back'

const DATASET_VERSION_VALUE_PREFIX = '__version__'

type FormValues = {
  taskName: string
  taskDescription?: string
  evalMode: string
  judgeMode: string
  modelId: string
  referenceModelId?: string
  datasetId: string
  datasetVersionId: string
  startTask: boolean
}

type ModelOption = {
  label: string
  value: string
}

const PAGE_SIZE = 30

const defaultValues: FormValues = {
  taskName: '',
  taskDescription: '',
  evalMode: '2',
  judgeMode: '1',
  modelId: '',
  referenceModelId: '',
  datasetId: '',
  datasetVersionId: '',
  startTask: true,
}

export default function CreateEvaluationTask() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { taskId, datasetId: urlDatasetId } = useSearch({
    from: '/_authenticated/space/model-evaluation/create',
  })
  const { activeSpace } = useAuth()
  const spaceId = activeSpace?.id ?? ''
  const { message } = useToast()
  const [loading, setLoading] = useState(false)
  const [datasetOptions, setDatasetOptions] = useState<DatasetTreeVO[]>([])
  const [modelOptions, setModelOptions] = useState<ModelOption[]>([])
  const [datasetLoading, setDatasetLoading] = useState(false)
  const [modelKeyword, setModelKeyword] = useState('')
  const [modelSearching, setModelSearching] = useState(false)
  const [modelLoadingMore, setModelLoadingMore] = useState(false)
  const [modelHasMore, setModelHasMore] = useState(true)
  const modelCurrentRef = useRef(1)
  const modelRequestingRef = useRef(false)

  const formRef = useRef<FormInstance>(null)
  const [formModel, setFormModel] = useState<FormValues>(defaultValues)

  const isEdit = Boolean(taskId)

  const rules = {
    taskName: {
      required: true,
      message: t('page.space.modelEvaluation.create.rules.taskName'),
    },
    evalMode: {
      required: true,
      message: t('page.space.modelEvaluation.create.rules.evalMode'),
    },
    judgeMode: {
      required: true,
      message: t('page.space.modelEvaluation.create.rules.judgeMode'),
    },
    modelId: {
      required: true,
      message: t('page.space.modelEvaluation.create.rules.modelId'),
    },
    datasetId: {
      required: true,
      message: t('page.space.modelEvaluation.create.rules.datasetId'),
    },
  }

  const loadDatasetOptions = useCallback(async () => {
    setDatasetLoading(true)
    const { error, data } = await datasetTreeGet({ spaceId, usageType: '3' })
    if (!error) {
      const list = data?.content || []
      setDatasetOptions(list)
      // 若 URL 携带了 datasetId 且当前表单尚未选择数据集，则自动回显
      if (urlDatasetId && !taskId) {
        const matched = list.find((item) => item.id === urlDatasetId)
        if (matched) {
          const firstVersionId = matched.versionList?.[0]?.id || ''
          setFormModel((prev) => ({
            ...prev,
            datasetId: prev.datasetId || urlDatasetId,
            datasetVersionId: prev.datasetVersionId || firstVersionId,
          }))
        }
      }
    }
    setDatasetLoading(false)
  }, [spaceId, urlDatasetId, taskId])

  const loadModelOptions = useCallback(
    async ({
      reset = false,
      keyword = modelKeyword,
    }: { reset?: boolean; keyword?: string } = {}) => {
      if (!spaceId || modelRequestingRef.current) return

      const current = reset ? 1 : modelCurrentRef.current
      modelRequestingRef.current = true
      if (reset) {
        setModelSearching(true)
      } else {
        setModelLoadingMore(true)
      }

      const { error, data } = await modelPageGeneralGet(
        {
          spaceId,
          current,
          size: PAGE_SIZE,
          status: '2',
          name: keyword || undefined,
        },
        { hideToast: true }
      )

      if (!error) {
        const nextOptions = (data?.content || [])
          .filter((item) => item.id)
          .map((item) => ({
            label: item.name || '',
            value: item.id || '',
          }))

        setModelOptions((previous) => {
          const base = reset ? [] : previous
          const unique = new Map<string, ModelOption>()
          base.forEach((item) => unique.set(item.value, item))
          nextOptions.forEach((item) => unique.set(item.value, item))
          return [...unique.values()]
        })
        modelCurrentRef.current = current + 1
        setModelHasMore(nextOptions.length >= PAGE_SIZE)
      }

      modelRequestingRef.current = false
      setModelSearching(false)
      setModelLoadingMore(false)
    },
    [modelKeyword, spaceId]
  )

  const loadDetail = useCallback(async () => {
    if (!taskId) return

    setLoading(true)
    const { error, data } = await modelEvaluationTaskDetailGet({
      taskId,
      spaceId,
    })
    setLoading(false)

    if (error || !data) return

    setFormModel({
      taskName: data.taskName || '',
      taskDescription: data.taskDescription || '',
      evalMode: String(data.evalMode || 1),
      judgeMode: String(data.judgeMode || 1),
      modelId: data.modelId || '',
      referenceModelId: data.referenceModelId || '',
      datasetId: data.datasetId || '',
      datasetVersionId: data.datasetVersionId || '',
      startTask: false,
    })
  }, [spaceId, taskId])

  useEffect(() => {
    if (!spaceId) return
    void loadDatasetOptions()
    void loadModelOptions({ reset: true, keyword: '' })
  }, [loadDatasetOptions, loadModelOptions, spaceId])

  useEffect(() => {
    if (!spaceId || !taskId) return
    void loadDetail()
  }, [spaceId, taskId, loadDetail])

  const handleInputChange = (
    name: keyof FormValues,
    value: FormValues[keyof FormValues]
  ) => {
    setFormModel((prev) => ({ ...prev, [name]: value }))
  }

  const handleDatasetChange = (value: string) => {
    if (value.startsWith(DATASET_VERSION_VALUE_PREFIX)) {
      const payload = value.slice(DATASET_VERSION_VALUE_PREFIX.length)
      const separatorIndex = payload.indexOf('::')
      if (separatorIndex > -1) {
        const selectedDatasetId = payload.slice(0, separatorIndex)
        const selectedDatasetVersionId = payload.slice(separatorIndex + 2)
        if (
          selectedDatasetId === formModel.datasetId &&
          selectedDatasetVersionId === formModel.datasetVersionId
        )
          return
        setFormModel((prev) => ({
          ...prev,
          datasetId: selectedDatasetId,
          datasetVersionId: selectedDatasetVersionId,
        }))
      }
      return
    }

    if (value === formModel.datasetId && formModel.datasetVersionId) return
    const selectedDataset = datasetOptions.find((item) => item.id === value)
    const firstVersionId = selectedDataset?.versionList?.[0]?.id || ''
    setFormModel((prev) => ({
      ...prev,
      datasetId: value,
      datasetVersionId: firstVersionId,
    }))
  }

  const handleModelSearch = (keyword: string) => {
    setModelKeyword(keyword)
    modelCurrentRef.current = 1
    void loadModelOptions({ reset: true, keyword })
  }

  const handleModelLoadMore = () => {
    void loadModelOptions({ reset: false, keyword: modelKeyword })
  }

  const datasetSelectValue = useMemo(() => {
    if (!formModel.datasetId) return ''
    if (!formModel.datasetVersionId) return formModel.datasetId
    return `${DATASET_VERSION_VALUE_PREFIX}${formModel.datasetId}::${formModel.datasetVersionId}`
  }, [formModel.datasetId, formModel.datasetVersionId])

  const handleSubmit = (isStart: boolean) => {
    if (!spaceId) return
    formModel.startTask = isStart

    formRef.current?.validate(async (valid: boolean) => {
      if (!valid) return

      const params = {
        ...formModel,
        evalMode: Number(formModel.evalMode),
        judgeMode: Number(formModel.judgeMode),
        referenceModelId: formModel.referenceModelId || undefined,
        taskDescription: formModel.taskDescription || undefined,
        spaceId,
      }

      setLoading(true)
      const { error } = isEdit
        ? await modelEvaluationTaskUpdatePost({
            ...params,
            taskId,
          })
        : await modelEvaluationTaskAddPost(params)
      setLoading(false)

      if (error) return

      message({
        variant: 'success',
        description: isEdit
          ? t('common.editSuccess')
          : t('common.createSuccess'),
      })

      navigate({ to: '/space/model-evaluation' })
    })
  }

  if (!spaceId) {
    return <SelectSpacePlaceholder />
  }

  return (
    <ViewLayout
      header={
        <SubBack
          title={
            isEdit
              ? t('page.space.modelEvaluation.create.editTitle')
              : t('page.space.modelEvaluation.create.createTitle')
          }
          onBack={() => navigate({ to: '/space/model-evaluation' })}
          showBottomBorder={false}
          className='pb-0'
          extraRender={
            <div className='flex items-center gap-[8px]'>
              <Button
                variant='outline'
                className='text-text-primary border-b1 bg-background h-[32px] px-[16px] text-[14px] font-medium'
                onClick={() => navigate({ to: '/space/model-evaluation' })}
              >
                {t('common.cancel')}
              </Button>
              <Button
                variant='outline'
                className='text-text-primary border-b1 bg-background hover:bg-layout h-[32px] px-[16px] text-[14px] font-medium transition-colors'
                onClick={() => handleSubmit(false)}
                disabled={loading}
              >
                {loading && !formModel.startTask
                  ? t('page.space.modelEvaluation.create.saving')
                  : t('page.space.modelEvaluation.create.saveTask')}
              </Button>
              <Button
                className='h-[32px] bg-[#165dff] px-[16px] text-[14px] font-medium text-white hover:bg-[#165dff]/90'
                onClick={() => handleSubmit(true)}
                disabled={loading}
              >
                {loading && formModel.startTask
                  ? t('page.space.modelEvaluation.create.submitting')
                  : t('common.submit')}
              </Button>
            </div>
          }
        />
      }
    >
      <div className="flex w-full flex-col pt-6 pb-6 font-['PingFang_SC:Regular',sans-serif]">
        <div className='bg-background border-b1 flex w-full flex-col items-center rounded-[8px] border px-[32px] py-6 shadow-sm dark:shadow-none'>
          <div className='flex w-full max-w-[800px] flex-col gap-[24px]'>
            <Form
              ref={formRef}
              formModel={formModel}
              setFormModel={setFormModel}
              rules={rules}
              labelPosition='top'
            >
              <div className='flex flex-col'>
                <section className='flex flex-col gap-0'>
                  <SectionTitle className='mb-[16px]'>
                    {t('page.space.modelEvaluation.create.basicInfo')}
                  </SectionTitle>

                  <FormItem
                    label={t('page.space.modelEvaluation.create.taskNameLabel')}
                    prop='taskName'
                    className='mx-0'
                  >
                    <div className='relative flex items-center'>
                      <Input
                        placeholder={t('common.pleaseInput')}
                        maxLength={50}
                        className='pe-[40px] text-[14px]'
                        value={formModel.taskName}
                        onChange={(e) =>
                          handleInputChange('taskName', e.target.value)
                        }
                      />
                      <span className='text-text-hint absolute right-3 text-[12px]'>
                        {String(formModel.taskName || '').length}/50
                      </span>
                    </div>
                    <div className='text-text-hint mt-2 text-[12px]'>
                      {t('page.space.modelEvaluation.create.taskNameHint')}
                    </div>
                  </FormItem>

                  <FormItem
                    label={t('page.space.modelEvaluation.create.taskDescLabel')}
                    prop='taskDescription'
                    className='mx-0'
                  >
                    <div className='relative'>
                      <Textarea
                        placeholder={t(
                          'page.space.modelEvaluation.create.taskDescPlaceholder'
                        )}
                        className='min-h-[140px] resize-none pb-[28px] text-[14px]'
                        maxLength={300}
                        value={formModel.taskDescription || ''}
                        onChange={(e) =>
                          handleInputChange('taskDescription', e.target.value)
                        }
                      />
                      <span className='text-text-hint absolute right-3 bottom-2 text-[12px]'>
                        {String(formModel.taskDescription || '').length}/300
                      </span>
                    </div>
                  </FormItem>
                </section>

                <section className='flex flex-col gap-0'>
                  <SectionTitle className='mb-[16px]'>
                    {t('page.space.modelEvaluation.create.evalMethod')}
                  </SectionTitle>

                  <FormItem
                    label={t(
                      'page.space.modelEvaluation.create.evalMethodLabel'
                    )}
                    prop='evalMode'
                    className='mx-0'
                  >
                    <div className='flex w-full gap-[16px]'>
                      {[
                        // { label: t('page.space.modelEvaluation.create.customEval'), value: '1', desc: t('page.space.modelEvaluation.create.customEvalDesc') },
                        {
                          label: t(
                            'page.space.modelEvaluation.create.baselineEval'
                          ),
                          value: '2',
                          desc: t(
                            'page.space.modelEvaluation.create.baselineEvalDesc'
                          ),
                        },
                      ].map((item) => (
                        <div
                          key={item.value}
                          className={`flex w-[calc(50%-8px)] cursor-pointer items-center justify-between gap-4 overflow-hidden rounded-[8px] border p-[16px] transition-all duration-200 ${formModel.evalMode === item.value ? 'bg-area border-[#165dff]' : 'bg-background border-b1 hover:border-[#97b9ec]'}`}
                          onClick={() =>
                            handleInputChange('evalMode', item.value)
                          }
                        >
                          <div className='flex h-full flex-[1_0_0] flex-col justify-center gap-[8px]'>
                            <span
                              className={`text-[16px] leading-[normal] font-medium ${formModel.evalMode === item.value ? 'text-[#165dff]' : 'text-text-primary'}`}
                            >
                              {item.label}
                            </span>
                            <span className='text-text-regular text-[12px] leading-[normal]'>
                              {item.desc}
                            </span>
                          </div>
                          <div className='relative size-[48px] shrink-0 overflow-hidden'>
                            <img
                              src={evalCardImg}
                              alt=''
                              className='pointer-events-none h-full w-full object-cover'
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </FormItem>
                </section>

                <section className='flex w-[calc(50%-8px)] flex-col gap-0'>
                  <SectionTitle className='mb-[16px]'>
                    {t('page.space.modelEvaluation.create.evalObject')}
                  </SectionTitle>

                  <FormItem
                    label={t(
                      'page.space.modelEvaluation.create.evalModelLabel'
                    )}
                    prop='modelId'
                    className='mx-0 w-full'
                  >
                    <SearchScrollSelect
                      value={formModel.modelId}
                      options={modelOptions}
                      placeholder={t(
                        'page.space.modelEvaluation.create.selectEvalModel'
                      )}
                      loading={modelSearching}
                      loadingMore={modelLoadingMore}
                      hasMore={modelHasMore}
                      displayLabel={
                        modelOptions.find(
                          (item) => item.value === formModel.modelId
                        )?.label
                      }
                      onSearch={handleModelSearch}
                      onLoadMore={handleModelLoadMore}
                      onValueChange={(val) => handleInputChange('modelId', val)}
                    />
                  </FormItem>
                </section>

                <section className='flex w-[calc(50%-8px)] flex-col gap-0'>
                  <SectionTitle className='!mb-[2px]'>
                    {t('page.space.modelEvaluation.create.evalDataset')}
                  </SectionTitle>

                  <FormItem
                    label=''
                    prop='datasetId'
                    className='mx-0 w-full [&_.formItemLabel]:hidden'
                  >
                    <div className='flex flex-col gap-[8px]'>
                      <div className='flex w-full items-center justify-between'>
                        <div className='flex items-center gap-[2px] text-[14px]'>
                          <span className='text-[#f53f3f]'>*</span>
                          <span className='text-text-primary ml-1'>
                            {t(
                              'page.space.modelEvaluation.create.evalDatasetLabel'
                            )}
                          </span>
                        </div>
                        <div className='flex items-center gap-[8px]'>
                          <div
                            className='border-b1 bg-layout hover:bg-muted flex size-[32px] cursor-pointer items-center justify-center rounded-[6px] border transition-colors'
                            onClick={loadDatasetOptions}
                            title={t(
                              'page.space.modelEvaluation.create.refreshDatasetList'
                            )}
                          >
                            <RefreshCw className='text-text-regular size-[14px]' />
                          </div>
                          <div
                            className='border-b1 text-text-primary flex h-[32px] cursor-pointer items-center justify-center gap-[8px] rounded-[6px] border-[1.25px] border-dashed px-[24px] text-[14px] transition-colors hover:border-[#165dff] hover:text-[#165dff]'
                            onClick={() => {
                              window.open(`/space/dataset/create`, '_blank')
                            }}
                          >
                            <Plus className='size-[14px]' />
                            <span>
                              {t(
                                'page.space.modelEvaluation.create.createDataset'
                              )}
                            </span>
                          </div>
                        </div>
                      </div>
                      <SelectComp
                        value={datasetSelectValue}
                        placeholder={t(
                          'page.space.modelEvaluation.create.selectEvalDataset'
                        )}
                        disabled={datasetLoading}
                        onValueChange={handleDatasetChange}
                      >
                        {datasetOptions.flatMap((datasetItem) => [
                          <SelectItem
                            key={datasetItem.id || ''}
                            value={datasetItem.id || ''}
                          >
                            {datasetItem.name || datasetItem.id || '-'}
                          </SelectItem>,
                          ...(datasetItem.versionList || [])
                            .filter((versionItem) => versionItem.id)
                            .map((versionItem) => (
                              <SelectItem
                                key={`${datasetItem.id || ''}-${versionItem.id || ''}`}
                                value={`${DATASET_VERSION_VALUE_PREFIX}${datasetItem.id || ''}::${versionItem.id || ''}`}
                              >
                                <span className='text-text-regular pl-5'>
                                  {`└ ${datasetItem.name || datasetItem.id || '-'} ${versionItem.versionName || versionItem.id || ''}`}
                                </span>
                              </SelectItem>
                            )),
                        ])}
                      </SelectComp>
                    </div>
                  </FormItem>
                </section>

                <section className='flex flex-col gap-0'>
                  <SectionTitle className='mb-[16px]'>
                    {t('page.space.modelEvaluation.create.evalRules')}
                  </SectionTitle>

                  <FormItem
                    label={t('page.space.modelEvaluation.create.evalDimension')}
                    prop='judgeMode'
                    className='mx-0'
                  >
                    <div className='flex w-full gap-[16px]'>
                      {[
                        {
                          label: t(
                            'page.space.modelEvaluation.create.autoCheck'
                          ),
                          value: '1',
                          desc: t(
                            'page.space.modelEvaluation.create.autoCheckDesc'
                          ),
                        },
                        {
                          label: t(
                            'page.space.modelEvaluation.create.manualCheck'
                          ),
                          value: '2',
                          desc: t(
                            'page.space.modelEvaluation.create.manualCheckDesc'
                          ),
                        },
                      ].map((item) => (
                        <div
                          key={item.value}
                          className={`flex flex-1 cursor-pointer items-center justify-between gap-4 overflow-hidden rounded-[8px] border p-[16px] transition-all duration-200 ${formModel.judgeMode === item.value ? 'bg-area border-[#165dff]' : 'bg-background border-b1 hover:border-[#97b9ec]'}`}
                          onClick={() =>
                            handleInputChange('judgeMode', item.value)
                          }
                        >
                          <div className='flex h-full flex-[1_0_0] flex-col justify-center gap-[8px]'>
                            <span
                              className={`text-[16px] leading-[normal] font-medium ${formModel.judgeMode === item.value ? 'text-[#165dff]' : 'text-text-primary'}`}
                            >
                              {item.label}
                            </span>
                            <span className='text-text-regular text-[12px] leading-[normal]'>
                              {item.desc}
                            </span>
                          </div>
                          <div className='relative size-[48px] shrink-0 overflow-hidden'>
                            <img
                              src={evalCardImg}
                              alt=''
                              className='pointer-events-none h-full w-full object-cover'
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </FormItem>
                </section>
              </div>
            </Form>
          </div>
        </div>
      </div>
    </ViewLayout>
  )
}
