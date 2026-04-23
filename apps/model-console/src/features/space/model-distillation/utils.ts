import { i18n } from '@/i18n'
import { formatDate } from '@/lib/utils'
import type {
  MetricPointResponseSchema,
  ModelDistillationTaskRecordResponse,
} from '@/servers'

export type MetricChartDataItem = {
  label: string
  epoch?: number
  step?: number
  value: number
}

/** 选项兜底：当接口返回列表中不存在当前值时插入回显 */
export const appendOptionIfMissing = <T extends { value: string }>(
  list: T[],
  target?: T | null
) => {
  if (!target?.value) {
    return list
  }

  if (list.some((item) => item.value === target.value)) {
    return list
  }

  return [target, ...list]
}

/** 读取 number 配置值，不合法时返回 fallback */
export const getConfigNumber = (
  config: Record<string, unknown> | undefined,
  key: string,
  fallback: number
) => {
  const value = Number(config?.[key])

  if (!Number.isFinite(value)) {
    return fallback
  }

  return value
}

/** 读取 string 配置值，不合法时返回 fallback */
export const getConfigString = (
  config: Record<string, unknown> | undefined,
  key: string,
  fallback: string
) => {
  const value = config?.[key]

  if (value === undefined || value === null || value === '') {
    return fallback
  }

  return String(value)
}

export const getPrecisionValue = (config: Record<string, unknown> | undefined) => {
  if (config?.bf16 === true) {
    return 'bf16'
  }

  if (config?.fp16 === true) {
    return 'fp16'
  }

  if (config?.fp32 === true) {
    return 'fp32'
  }

  return getConfigString(config, 'precision', 'auto')
}

export const buildPrecisionConfig = (precision: string) => {
  if (precision === 'bf16') {
    return { bf16: true }
  }

  if (precision === 'fp16') {
    return { fp16: true }
  }

  if (precision === 'fp32') {
    return { fp32: true }
  }

  return {}
}

export const isLoraAlphaAutoLinked = (loraRank: string, loraAlpha: string) => {
  const rankNumber = Number(loraRank)
  const alphaNumber = Number(loraAlpha)

  if (!Number.isFinite(rankNumber) || !Number.isFinite(alphaNumber)) {
    return false
  }

  return alphaNumber === rankNumber * 2
}

export const getValidParamSize = (paramSize?: number) => {
  if (!Number.isFinite(paramSize) || Number(paramSize) <= 0) {
    return undefined
  }

  return Number(paramSize)
}

export const formatParamSizeText = (paramSize?: number) => {
  const validParamSize = getValidParamSize(paramSize)

  if (!validParamSize) {
    return ''
  }

  return `${validParamSize}` + `${i18n.t('common.unit.param')}`
}

export const toDisplayValue = (value?: string | number | null) => {
  if (value === undefined || value === null || value === '') {
    return '-'
  }

  return String(value)
}

export const formatTimeText = (value?: string) => {
  if (!value) {
    return '-'
  }

  const formatted = formatDate(value)
  return formatted || '-'
}

export const formatTokenCount = (value?: number) => {
  if (value === undefined || value === null || Number.isNaN(Number(value))) {
    return '-'
  }

  return new Intl.NumberFormat('zh-CN').format(Number(value))
}

export const formatMetricValue = (value?: number | null) => {
  if (value === undefined || value === null || Number.isNaN(Number(value))) {
    return '-'
  }

  const numericValue = Number(value)

  if (Math.abs(numericValue) >= 1 || numericValue === 0) {
    return numericValue.toFixed(4).replace(/\.?0+$/, '')
  }

  return numericValue.toFixed(6).replace(/\.?0+$/, '')
}

export const formatMetricSeries = (
  list?: MetricPointResponseSchema[]
): MetricChartDataItem[] => {
  if (!list?.length) {
    return []
  }

  return list.map((item) => {
    const numericValue = Number(item.value || 0)
    const step = Number(item.step)
    const epoch = Number(item.epoch)
    const hasStep = Number.isFinite(step)
    const hasEpoch = Number.isFinite(epoch)

    return {
      label: hasStep ? `Step ${step}` : hasEpoch ? `Epoch ${epoch}` : '-',
      step: hasStep ? step : undefined,
      epoch: hasEpoch ? epoch : undefined,
      value: numericValue,
    }
  })
}

/** 执行记录去重，按 id 保留后出现的记录 */
export const dedupeRecordList = (
  list: ModelDistillationTaskRecordResponse[]
) => {
  const recordMap = new Map<string, ModelDistillationTaskRecordResponse>()

  list.forEach((item) => {
    recordMap.set(item.id, item)
  })

  return Array.from(recordMap.values())
}

/** 删除后恢复选中态：优先后一个，再前一个，最后兜底首个 */
export const resolveNextSelectedRecordId = (
  previousRecordList: ModelDistillationTaskRecordResponse[],
  previousSelectedRecordId: string,
  deletedRecordIdSet: Set<string>
) => {
  if (!previousRecordList.length) {
    return ''
  }

  if (!previousSelectedRecordId) {
    return (
      previousRecordList.find((item) => !deletedRecordIdSet.has(item.id))?.id ||
      ''
    )
  }

  if (!deletedRecordIdSet.has(previousSelectedRecordId)) {
    return previousSelectedRecordId
  }

  const selectedIndex = previousRecordList.findIndex(
    (item) => item.id === previousSelectedRecordId
  )

  if (selectedIndex === -1) {
    return (
      previousRecordList.find((item) => !deletedRecordIdSet.has(item.id))?.id ||
      ''
    )
  }

  for (let index = selectedIndex + 1; index < previousRecordList.length; index++) {
    const candidate = previousRecordList[index]
    if (!deletedRecordIdSet.has(candidate.id)) {
      return candidate.id
    }
  }

  for (let index = selectedIndex - 1; index >= 0; index--) {
    const candidate = previousRecordList[index]
    if (!deletedRecordIdSet.has(candidate.id)) {
      return candidate.id
    }
  }

  return ''
}
