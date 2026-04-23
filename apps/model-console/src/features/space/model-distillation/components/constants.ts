import { i18n } from "@/i18n"

type StatusCircleType = 'default' | 'success' | 'primary' | 'error' | 'warning'
/*
1:  //待开shi
  2: //完成

  3: //蒸馏中
  4: //失败
  5: //取消
*/
export const distillationStatusCircleMap: Record<string, StatusCircleType> = {
  1: 'warning',
  2: 'success',
  3: 'primary',
  4: 'error',
  5: 'default',
}

export const formatDatasetCount = (value?: number) => {
  if (value === undefined || value === null || Number.isNaN(Number(value))) {
    return '-'
  }

  return new Intl.NumberFormat('zh-CN').format(Number(value))
}


export const precisionOptions = [
  { label: 'auto', value: 'auto' },
  { label: 'fp16', value: 'fp16' },
  { label: 'bf16', value: 'bf16' },
  { label: 'fp32', value: 'fp32' },
]

export const loraTargetModuleOptions = [
  { label: 'all', value: 'all' },
  { label: 'q_proj', value: 'q_proj' },
  { label: 'v_proj', value: 'v_proj' },
  // {
  //   label: 'q_proj,k_proj,v_proj,o_proj',
  //   value: 'q_proj,k_proj,v_proj,o_proj',
  // },
]

export const loraRankOptions = [/* '4',  */'8', '16'/* , '32', '64' */].map((item) => ({
  label: item,
  value: item,
}))

export const loraAlphaOptions = ['8', '16', '32', '64'/* , '128' */].map((item) => ({
  label: item,
  value: item,
}))
export const teacherValidationLabelMap: Record<string, string> = {
  '1': i18n.t('page.modelDistillation.form.teacherValidationAutoTitle'),
  '2': i18n.t('page.modelDistillation.form.teacherValidationManualTitle'),
}

  const strategyFallbackLabelMap: Record<string, string> = {
    '1': i18n.t('page.modelDistillation.form.strategyOptions.logit'),
    '2': i18n.t('page.modelDistillation.form.strategyOptions.feature'),
    '3': i18n.t('page.modelDistillation.form.strategyOptions.blackBox'),
  }
