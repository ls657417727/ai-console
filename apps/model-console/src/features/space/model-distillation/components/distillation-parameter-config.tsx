import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Checkbox,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormRequiredLabel,
} from '@gce/ui'
import DistillationParamSlider from './distillation-param-slider'
import SelectComp from '@/components/select/select'
import QuestionTips from '@/components/common/question-tips'
import { cn } from '@/lib/utils'
import {
  getConfigNumber,
  getConfigString,
  getPrecisionValue,
  isLoraAlphaAutoLinked,
} from '../utils'

type OptionItem = {
  label: string
  value: string
}

type DistillationParameterConfigProps = {
  precisionOptions: OptionItem[]
  loraTargetModuleOptions: OptionItem[]
  loraRankOptions: OptionItem[]
  loraAlphaOptions: OptionItem[]
  withGrid?: boolean
  className?: string
} & (
  | {
      mode: 'edit'
      form: any
      isLoraAlphaAutoLinked: boolean
      setIsLoraAlphaAutoLinked: (nextChecked: boolean) => void
    }
  | {
      mode: 'readonly'
      paramConfig: Record<string, unknown>
    }
)

const ParameterLabel = ({
  label,
  required = false,
  tipsContent,
  plain = false,
}: {
  label: string
  required?: boolean
  tipsContent?: ReactNode
  plain?: boolean
}) => {
  if (plain) {
    return (
      <div className='mb-2 text-sm leading-[auto]'>
        <span className='inline-flex items-center gap-2'>
          <span>
            {required ? <span className='mr-1 text-error'>*</span> : null}
            {label}
          </span>
          {tipsContent ? <QuestionTips content={tipsContent} /> : null}
        </span>
      </div>
    )
  }

  const LabelComp = required ? FormRequiredLabel : FormLabel
  return (
    <LabelComp>
      <span className='inline-flex items-center gap-2'>
        {label}
        {tipsContent ? <QuestionTips content={tipsContent} /> : null}
      </span>
    </LabelComp>
  )
}

const ReadonlyFieldBox = ({
  label,
  required = false,
  tipsContent,
  children,
}: {
  label: string
  required?: boolean
  tipsContent?: ReactNode
  children: ReactNode
}) => {
  return (
    <div>
      <ParameterLabel
        label={label}
        required={required}
        tipsContent={tipsContent}
        plain
      ></ParameterLabel>
      {children}
    </div>
  )
}
/**参数配置、编辑和只读 */
export default function DistillationParameterConfig(
  props: DistillationParameterConfigProps
) {
  const { t } = useTranslation()
  const tips = {
    learningRate: t('page.modelDistillation.form.parameterTips.learningRate'),
    trainEpochs: t('page.modelDistillation.form.parameterTips.trainEpochs'),
    maxSequenceLength: t(
      'page.modelDistillation.form.parameterTips.maxSequenceLength'
    ),
    precision: t('page.modelDistillation.form.parameterTips.precision'),
    loraTargetModules: t(
      'page.modelDistillation.form.parameterTips.loraTargetModules'
    ),
    loraRank: t('page.modelDistillation.form.parameterTips.loraRank'),
    loraDropout: t('page.modelDistillation.form.parameterTips.loraDropout'),
    loraAlpha: t('page.modelDistillation.form.parameterTips.loraAlpha'),
    autoLink: t('page.modelDistillation.form.parameterTips.autoLink'),
  }
  const readonlyLoraRank =
    props.mode === 'readonly'
      ? getConfigString(
          props.paramConfig,
          'lora_rank',
          getConfigString(props.paramConfig, 'loraRank', '8')
        )
      : ''
  const readonlyLoraAlpha =
    props.mode === 'readonly'
      ? getConfigString(
          props.paramConfig,
          'lora_alpha',
          getConfigString(props.paramConfig, 'loraAlpha', '8')
        )
      : ''
  const readonlyLoraAlphaAutoLinked =
    props.mode === 'readonly'
      ? isLoraAlphaAutoLinked(readonlyLoraRank, readonlyLoraAlpha)
      : false

  const fieldNodes =
    props.mode === 'edit' ? (
      <>
        <FormField
          control={props.form.control}
          name='learningRate'
          render={({ field }) => (
            <FormItem>
              <ParameterLabel
                label={t('page.modelDistillation.form.fields.learningRate')}
                required
                tipsContent={tips.learningRate}
              />
              <FormControl>
                <DistillationParamSlider
                  min={0.0000000001}
                  max={0.0001}
                  step={0.0000000001}
                  inputStep={0.0000000001}
                  leftLabel='1e-10'
                  rightLabel='0.0001'
                  value={field.value}
                  onChange={field.onChange}
                ></DistillationParamSlider>
              </FormControl>
              <FormMessage></FormMessage>
            </FormItem>
          )}
        ></FormField>

        <FormField
          control={props.form.control}
          name='trainEpochs'
          render={({ field }) => (
            <FormItem>
              <ParameterLabel
                label={t('page.modelDistillation.form.fields.trainEpochs')}
                required
                tipsContent={tips.trainEpochs}
              />
              <FormControl>
                <DistillationParamSlider
                  min={1}
                  max={50}
                  step={1}
                  leftLabel='1'
                  rightLabel='50'
                  value={field.value}
                  onChange={field.onChange}
                ></DistillationParamSlider>
              </FormControl>
              <FormMessage></FormMessage>
            </FormItem>
          )}
        ></FormField>

        <FormField
          control={props.form.control}
          name='maxSequenceLength'
          render={({ field }) => (
            <FormItem>
              <ParameterLabel
                label={t('page.modelDistillation.form.fields.maxSequenceLength')}
                tipsContent={tips.maxSequenceLength}
              />
              <FormControl>
                <DistillationParamSlider
                  min={256}
                  max={8192}
                  step={256}
                  leftLabel='256'
                  rightLabel='8192'
                  value={field.value}
                  onChange={field.onChange}
                ></DistillationParamSlider>
              </FormControl>
              <FormMessage></FormMessage>
            </FormItem>
          )}
        ></FormField>

        <FormField
          control={props.form.control}
          name='precision'
          render={({ field }) => (
            <FormItem>
              <ParameterLabel
                label={t('page.modelDistillation.form.fields.precision')}
                tipsContent={tips.precision}
              />
              <FormControl>
                <SelectComp
                  value={field.value}
                  options={props.precisionOptions}
                  placeholder={t('common.pleaseSelect')}
                  onValueChange={field.onChange}
                ></SelectComp>
              </FormControl>
              <FormMessage></FormMessage>
            </FormItem>
          )}
        ></FormField>

        <FormField
          control={props.form.control}
          name='loraTargetModules'
          render={({ field }) => (
            <FormItem>
              <ParameterLabel
                label={t('page.modelDistillation.form.fields.loraTargetModules')}
                tipsContent={tips.loraTargetModules}
              />
              <FormControl>
                <SelectComp
                  value={field.value}
                  options={props.loraTargetModuleOptions}
                  placeholder={t('common.pleaseSelect')}
                  onValueChange={field.onChange}
                ></SelectComp>
              </FormControl>
              <FormMessage></FormMessage>
            </FormItem>
          )}
        ></FormField>

        <FormField
          control={props.form.control}
          name='loraRank'
          render={({ field }) => (
            <FormItem>
              <ParameterLabel
                label={t('page.modelDistillation.form.fields.loraRank')}
                tipsContent={tips.loraRank}
              />
              <FormControl>
                <SelectComp
                  value={field.value}
                  options={props.loraRankOptions}
                  placeholder={t('common.pleaseSelect')}
                  onValueChange={field.onChange}
                ></SelectComp>
              </FormControl>
              <FormMessage></FormMessage>
            </FormItem>
          )}
        ></FormField>

        <FormField
          control={props.form.control}
          name='loraDropout'
          render={({ field }) => (
            <FormItem>
              <ParameterLabel
                label={t('page.modelDistillation.form.fields.loraDropout')}
                tipsContent={tips.loraDropout}
              />
              <FormControl>
                <DistillationParamSlider
                  min={0.01}
                  max={0.5}
                  step={0.01}
                  inputStep={0.01}
                  leftLabel='0.01'
                  rightLabel='0.5'
                  value={field.value}
                  onChange={field.onChange}
                ></DistillationParamSlider>
              </FormControl>
              <FormMessage></FormMessage>
            </FormItem>
          )}
        ></FormField>

        <FormField
          control={props.form.control}
          name='loraAlpha'
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                <span className='inline-flex items-center justify-between gap-3'>
                  <span className='inline-flex items-center gap-2'>
                    {t('page.modelDistillation.form.fields.loraAlpha')}
                    <QuestionTips content={tips.loraAlpha} />
                  </span>
                  <span className='inline-flex items-center gap-2 text-sm font-normal'>
                    <Checkbox
                      checked={props.isLoraAlphaAutoLinked}
                      onCheckedChange={(checked) => {
                        const nextChecked = checked === true
                        props.setIsLoraAlphaAutoLinked(nextChecked)
                        if (nextChecked) {
                          props.form.setValue(
                            'loraAlpha',
                            String(Number(props.form.getValues('loraRank')) * 2)
                          )
                        }
                      }}
                    ></Checkbox>
                    <span className='text-text-regular'>
                      {t('page.modelDistillation.form.autoLink')}
                    </span>
                    <QuestionTips content={tips.autoLink} />
                  </span>
                </span>
              </FormLabel>
              <FormControl>
                <SelectComp
                  value={field.value}
                  options={props.loraAlphaOptions}
                  disabled={props.isLoraAlphaAutoLinked}
                  placeholder={t('common.pleaseSelect')}
                  onValueChange={field.onChange}
                ></SelectComp>
              </FormControl>
              <FormMessage></FormMessage>
            </FormItem>
          )}
        ></FormField>
      </>
    ) : (
      <>
        <ReadonlyFieldBox
          label={t('page.modelDistillation.form.fields.learningRate')}
          required
          tipsContent={tips.learningRate}
        >
          <DistillationParamSlider
            min={0.0000000001}
            max={0.0001}
            step={0.0000000001}
            inputStep={0.0000000001}
            leftLabel='1e-10'
            rightLabel='0.0001'
            value={getConfigNumber(
              props.paramConfig,
              'learning_rate',
              getConfigNumber(props.paramConfig, 'learningRate', 0.0001)
            )}
            disabled
            onChange={() => {}}
          ></DistillationParamSlider>
        </ReadonlyFieldBox>

        <ReadonlyFieldBox
          label={t('page.modelDistillation.form.fields.trainEpochs')}
          required
          tipsContent={tips.trainEpochs}
        >
          <DistillationParamSlider
            min={1}
            max={50}
            step={1}
            leftLabel='1'
            rightLabel='50'
            value={getConfigNumber(
              props.paramConfig,
              'num_train_epochs',
              getConfigNumber(props.paramConfig, 'trainEpochs', 1)
            )}
            disabled
            onChange={() => {}}
          ></DistillationParamSlider>
        </ReadonlyFieldBox>

        <ReadonlyFieldBox
          label={t('page.modelDistillation.form.fields.maxSequenceLength')}
          tipsContent={tips.maxSequenceLength}
        >
          <DistillationParamSlider
            min={256}
            max={8192}
            step={256}
            leftLabel='256'
            rightLabel='8192'
            value={getConfigNumber(
              props.paramConfig,
              'cutoff_len',
              getConfigNumber(props.paramConfig, 'maxSequenceLength', 2048)
            )}
            disabled
            onChange={() => {}}
          ></DistillationParamSlider>
        </ReadonlyFieldBox>

        <ReadonlyFieldBox
          label={t('page.modelDistillation.form.fields.precision')}
          tipsContent={tips.precision}
        >
          <SelectComp
            disabled
            value={getPrecisionValue(props.paramConfig)}
            options={props.precisionOptions}
          ></SelectComp>
        </ReadonlyFieldBox>

        <ReadonlyFieldBox
          label={t('page.modelDistillation.form.fields.loraTargetModules')}
          tipsContent={tips.loraTargetModules}
        >
          <SelectComp
            disabled
            value={getConfigString(
              props.paramConfig,
              'lora_target',
              getConfigString(props.paramConfig, 'loraTargetModules', 'all')
            )}
            options={props.loraTargetModuleOptions}
          ></SelectComp>
        </ReadonlyFieldBox>

        <ReadonlyFieldBox
          label={t('page.modelDistillation.form.fields.loraRank')}
          tipsContent={tips.loraRank}
        >
          <SelectComp
            disabled
            value={getConfigString(
              props.paramConfig,
              'lora_rank',
              getConfigString(props.paramConfig, 'loraRank', '8')
            )}
            options={props.loraRankOptions}
          ></SelectComp>
        </ReadonlyFieldBox>

        <ReadonlyFieldBox
          label={t('page.modelDistillation.form.fields.loraDropout')}
          tipsContent={tips.loraDropout}
        >
          <DistillationParamSlider
            min={0.01}
            max={0.5}
            step={0.01}
            inputStep={0.01}
            leftLabel='0.01'
            rightLabel='0.5'
            value={getConfigNumber(
              props.paramConfig,
              'lora_dropout',
              getConfigNumber(props.paramConfig, 'loraDropout', 0.05)
            )}
            disabled
            onChange={() => {}}
          ></DistillationParamSlider>
        </ReadonlyFieldBox>

        <div>
          <div className='mb-2 flex items-center justify-between gap-3'>
            <span className='inline-flex items-center gap-2 text-sm leading-[auto]'>
              {t('page.modelDistillation.form.fields.loraAlpha')}
              <QuestionTips content={tips.loraAlpha} />
            </span>
            <span className='inline-flex items-center gap-2 text-sm font-normal'>
              <Checkbox
                checked={readonlyLoraAlphaAutoLinked}
                disabled
              ></Checkbox>
              <span className='text-text-regular'>
                {t('page.modelDistillation.form.autoLink')}
              </span>
              <QuestionTips content={tips.autoLink} />
            </span>
          </div>
          <SelectComp
            disabled
            value={readonlyLoraAlpha}
            options={props.loraAlphaOptions}
          ></SelectComp>
        </div>
      </>
    )

  if (props.withGrid === false) {
    return <>{fieldNodes}</>
  }

  return (
    <div className={cn('grid gap-x-6 gap-y-2 md:grid-cols-2', props.className)}>
      {fieldNodes}
    </div>
  )
}
