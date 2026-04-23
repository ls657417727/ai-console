import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import DistillationParamSlider from './distillation-param-slider'
import SelectComp from '@/components/select/select'
import QuestionTips from '@/components/common/question-tips'
import DistillationParameterConfig from './distillation-parameter-config'
import { toDisplayValue } from '../utils'

type DetailInfoItemData = {
  label: string
  value: ReactNode
  className?: string
}

type OptionItem = {
  label: string
  value: string
}

type DistillationDetailInfoTabProps = {
  detailTexts: {
    tabs: {
      info: string
    }
    sections: {
      basicInfo: string
      trainingData: string
      trainingParameters: string
    }
  }
  executionInfoItems: DetailInfoItemData[]
  basicInfoItems: DetailInfoItemData[]
  trainingDataItems: DetailInfoItemData[]
  strategyTypeValue: string
  strategyOptions: OptionItem[]
  shouldShowTemperatureCoefficient: boolean
  temperatureCoefficient?: string | number | null
  paramConfig: Record<string, unknown>
  precisionOptions: OptionItem[]
  loraTargetModuleOptions: OptionItem[]
  loraRankOptions: OptionItem[]
  loraAlphaOptions: OptionItem[]
}

const DetailSection = ({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) => {
  return (
    <section className='space-y-4'>
      <div className='text-text-primary text-base font-[500]'>{title}</div>
      {children}
    </section>
  )
}

const DetailInfoItem = ({
  label,
  value,
  className,
}: {
  label: string
  value: ReactNode
  className?: string
}) => {
  return (
    <div className={cn('flex min-w-0 items-start gap-2', className)}>
      <div className='text-text-regular shrink-0 text-sm'>{label}:</div>
      <div className='text-text-primary min-w-0 flex-1 break-all text-sm'>
        {value}
      </div>
    </div>
  )
}

const ReadonlyFieldLabel = ({
  label,
  tipsContent,
}: {
  label: string
  tipsContent?: ReactNode
}) => {
  return (
    <div className='mb-2 text-sm font-medium'>
      <span className='inline-flex items-center gap-2'>
        {label}
        {tipsContent ? <QuestionTips content={tipsContent}></QuestionTips> : null}
      </span>
    </div>
  )
}

const ReadonlySelectField = ({
  label,
  value,
  options,
  tipsContent,
}: {
  label: string
  value: string
  options: OptionItem[]
  tipsContent?: ReactNode
}) => {
  return (
    <div>
      <ReadonlyFieldLabel label={label} tipsContent={tipsContent}></ReadonlyFieldLabel>
      <SelectComp disabled value={value || ''} options={options}></SelectComp>
    </div>
  )
}

const DistillationDetailInfoTab = ({
  detailTexts,
  executionInfoItems,
  basicInfoItems,
  trainingDataItems,
  strategyTypeValue,
  strategyOptions,
  shouldShowTemperatureCoefficient,
  temperatureCoefficient,
  paramConfig,
  precisionOptions,
  loraTargetModuleOptions,
  loraRankOptions,
  loraAlphaOptions,
}: DistillationDetailInfoTabProps) => {
  const { t } = useTranslation()
  const strategyTipsContent = (
    <div className='max-w-[320px] space-y-3 text-sm leading-6'>
      <div className='text-base font-medium mt-2'>
        {t('page.modelDistillation.form.strategyTips.title')}
      </div>
      <div>
        <div className='font-medium'>
          • {t('page.modelDistillation.form.strategyTips.logitTitle')}
        </div>
        <div className='text-text-regular'>
          {t('page.modelDistillation.form.strategyTips.logitDescription')}
        </div>
        <div className='text-text-regular'>
          {t('page.modelDistillation.form.strategyTips.logitScene')}
        </div>
      </div>
      <div>
        <div className='font-medium'>
          • {t('page.modelDistillation.form.strategyTips.featureTitle')}
        </div>
        <div className='text-text-regular'>
          {t('page.modelDistillation.form.strategyTips.featureDescription')}
        </div>
        <div className='text-text-regular'>
          {t('page.modelDistillation.form.strategyTips.featureScene')}
        </div>
      </div>
      <div>
        <div className='font-medium'>
          • {t('page.modelDistillation.form.strategyTips.blackBoxTitle')}
        </div>
        <div className='text-text-regular'>
          {t('page.modelDistillation.form.strategyTips.blackBoxDescription')}
        </div>
        <div className='text-text-regular'>
          {t('page.modelDistillation.form.strategyTips.blackBoxScene')}
        </div>
      </div>
    </div>
  )

  return (
    <div className='space-y-6'>
      <DetailSection title={detailTexts.tabs.info}>
        <div className='grid gap-4 md:grid-cols-2 sm:grid-cols-1'>
          {executionInfoItems.map((item) => (
            <DetailInfoItem key={item.label} label={item.label} value={item.value} />
          ))}
        </div>
      </DetailSection>

      <DetailSection title={detailTexts.sections.basicInfo}>
        <div className='grid gap-4 md:grid-cols-2 sm:grid-cols-1'>
          {basicInfoItems.map((item) => (
            <DetailInfoItem
              key={item.label}
              label={item.label}
              value={item.value}
              className={item.className || ''}
            />
          ))}
        </div>
      </DetailSection>

      <DetailSection title={detailTexts.sections.trainingData}>
        <div className='grid gap-4 md:grid-cols-2'>
          {trainingDataItems.map((item) => (
            <DetailInfoItem key={item.label} label={item.label} value={item.value} />
          ))}
        </div>
      </DetailSection>

      <DetailSection title={detailTexts.sections.trainingParameters}>
        <div className='grid gap-x-6 gap-y-4 md:grid-cols-2'>
          <DistillationParameterConfig
            mode='readonly'
            withGrid={false}
            paramConfig={paramConfig}
            precisionOptions={precisionOptions}
            loraTargetModuleOptions={loraTargetModuleOptions}
            loraRankOptions={loraRankOptions}
            loraAlphaOptions={loraAlphaOptions}
          />
        </div>
      </DetailSection>
    </div>
  )
}

export default DistillationDetailInfoTab
