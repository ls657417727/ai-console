import dayjs from 'dayjs'
import type { TableFormSearchConfig } from '@/components/table/table-form-search'
import {
  QUERY_LOG_FILTER_RISK_WARNING_ENUMS,
  QUERY_LOG_FILTER_RISK_WARNING_OPTIONS,
  QUERY_LOG_RISK_WARNING_ENUMS,
  VIOLATION_RULE_FILTER_STATUS_ENUMS,
  VIOLATION_RULE_FILTER_STATUS_OPTIONS,
  VIOLATION_RULE_STATUS_ENUMS,
  WARNING_RECORD_FILTER_RISK_WARNING_ENUMS,
  WARNING_RECORD_FILTER_RISK_WARNING_OPTIONS,
  WARNING_RECORD_OPERATOR_AVATAR_STYLE_ENUMS,
  WARNING_RECORD_RISK_WARNING_ENUMS,
} from './enums'
import type {
  BlacklistFilterState,
  MathLogOperatorDisplayInfo,
  QueryLogFilterState,
  QueryLogItem,
  ViolationRuleFilterState,
  WarningRecordFilterState,
  WarningRecordItem,
} from './type'

export function getDefaultViolationRuleFilters(): ViolationRuleFilterState {
  return {
    ruleName: '',
    status: VIOLATION_RULE_FILTER_STATUS_ENUMS.ALL,
  }
}

export function getViolationRuleSearchFormOptions(): TableFormSearchConfig<ViolationRuleFilterState> {
  return {
    searchFields: [
      {
        key: 'ruleName',
        type: 'input',
        placeholder: '规则名称',
        itemWidth: 180,
      },
      {
        key: 'status',
        type: 'select',
        placeholder: '状态',
        options: VIOLATION_RULE_FILTER_STATUS_OPTIONS.map((option) => ({
          value: option.value,
          label: option.label,
        })),
        defaultValue: VIOLATION_RULE_FILTER_STATUS_ENUMS.ALL,
        itemWidth: 180,
      },
    ],
  }
}

export function normalizeViolationRuleFilters(
  values: Record<string, unknown>
): ViolationRuleFilterState {
  return {
    ruleName: typeof values.ruleName === 'string' ? values.ruleName : '',
    status:
      (values.status as ViolationRuleFilterState['status']) ??
      getDefaultViolationRuleFilters().status,
  }
}

export function getDefaultQueryLogFilters(): QueryLogFilterState {
  return {
    keyword: '',
    riskWarning: QUERY_LOG_FILTER_RISK_WARNING_ENUMS.ALL,
    timeRange: [],
  }
}

export function getQueryLogSearchFormOptions(): TableFormSearchConfig<QueryLogFilterState> {
  return {
    searchFields: [
      {
        key: 'keyword',
        type: 'input',
        placeholder: '请输入用户名、姓名、学工号',
        itemWidth: 180,
      },
      {
        key: 'riskWarning',
        type: 'select',
        placeholder: '风险预警',
        options: QUERY_LOG_FILTER_RISK_WARNING_OPTIONS.map((option) => ({
          value: option.value,
          label: option.label,
        })),
        defaultValue: QUERY_LOG_FILTER_RISK_WARNING_ENUMS.ALL,
        itemWidth: 180,
      },
      {
        key: 'timeRange',
        type: 'dateRange',
        itemWidth: 180,
      },
    ],
  }
}

export function normalizeQueryLogFilters(
  values: Record<string, unknown>
): QueryLogFilterState {
  return {
    keyword: typeof values.keyword === 'string' ? values.keyword.trim() : '',
    riskWarning:
      (values.riskWarning as QueryLogFilterState['riskWarning']) ??
      getDefaultQueryLogFilters().riskWarning,
    timeRange: normalizeTimeRange(values.timeRange),
  }
}

export function getDefaultWarningRecordFilters(): WarningRecordFilterState {
  return {
    keyword: '',
    agentName: '',
    riskWarning: WARNING_RECORD_FILTER_RISK_WARNING_ENUMS.ALL,
    timeRange: [],
  }
}

export function getWarningRecordSearchFormOptions(): TableFormSearchConfig<WarningRecordFilterState> {
  return {
    searchFields: [
      {
        key: 'keyword',
        type: 'input',
        placeholder: '请输入用户名、姓名、学工号',
        itemWidth: 180,
      },
      {
        key: 'agentName',
        type: 'input',
        placeholder: '智能体名称',
        itemWidth: 180,
      },
      {
        key: 'riskWarning',
        type: 'select',
        placeholder: '风险预警',
        options: WARNING_RECORD_FILTER_RISK_WARNING_OPTIONS.map((option) => ({
          value: option.value,
          label: option.label,
        })),
        defaultValue: WARNING_RECORD_FILTER_RISK_WARNING_ENUMS.ALL,
        itemWidth: 180,
      },
      {
        key: 'timeRange',
        type: 'dateRange',
        itemWidth: 180,
      },
    ],
  }
}

export function normalizeWarningRecordFilters(
  values: Record<string, unknown>
): WarningRecordFilterState {
  return {
    keyword: typeof values.keyword === 'string' ? values.keyword.trim() : '',
    agentName:
      typeof values.agentName === 'string' ? values.agentName.trim() : '',
    riskWarning:
      (values.riskWarning as WarningRecordFilterState['riskWarning']) ??
      getDefaultWarningRecordFilters().riskWarning,
    timeRange: normalizeTimeRange(values.timeRange),
  }
}

export function getDefaultBlacklistFilters(): BlacklistFilterState {
  return {
    keyword: '',
    timeRange: [],
  }
}

/**
 * 将违规规则筛选状态转换为接口可识别的 enabled 参数。
 */
export function getViolationRuleEnabledParam(
  status: ViolationRuleFilterState['status']
): boolean | undefined {
  if (status === VIOLATION_RULE_FILTER_STATUS_ENUMS.ENABLED) {
    return true
  }
  if (status === VIOLATION_RULE_FILTER_STATUS_ENUMS.DISABLED) {
    return false
  }
  return undefined
}

export function getBlacklistSearchFormOptions(): TableFormSearchConfig<BlacklistFilterState> {
  return {
    searchFields: [
      {
        key: 'keyword',
        type: 'input',
        placeholder: '请输入用户名、姓名、学工号',
        itemWidth: 180,
      },
      {
        key: 'timeRange',
        type: 'dateRange',
        itemWidth: 180,
      },
    ],
  }
}

export function normalizeBlacklistFilters(
  values: Record<string, unknown>
): BlacklistFilterState {
  return {
    keyword: typeof values.keyword === 'string' ? values.keyword.trim() : '',
    timeRange: normalizeTimeRange(values.timeRange),
  }
}

export function normalizeTimeRange(timeRange: unknown): string[] {
  if (!Array.isArray(timeRange)) {
    return []
  }

  const normalizedItems = timeRange
    .slice(0, 2)
    .map((item) => {
      if (typeof item === 'string') {
        return item.trim()
      }

      const itemDate = dayjs(item)
      if (!itemDate.isValid()) {
        return ''
      }

      return itemDate.format('YYYY-MM-DD HH:mm:ss')
    })
    .filter((item) => item.length > 0)

  if (normalizedItems.length !== 2) {
    return []
  }

  return normalizedItems
}

export function matchesTimeRange(
  time?: string,
  timeRange: string[] = []
): boolean {
  if (!time || timeRange.length !== 2) {
    return true
  }

  const startTime = dayjs(timeRange[0])
  const endTime = dayjs(timeRange[1])
  const currentTime = dayjs(time)

  if (!startTime.isValid() || !endTime.isValid() || !currentTime.isValid()) {
    return true
  }

  return (
    (currentTime.isAfter(startTime) || currentTime.isSame(startTime)) &&
    (currentTime.isBefore(endTime) || currentTime.isSame(endTime))
  )
}

export function getMathLogDateRangeParams(timeRange: string[]): {
  create_time_start?: string
  create_time_end?: string
} {
  if (timeRange.length !== 2) {
    return {}
  }

  const startTime = dayjs(timeRange[0])
  const endTime = dayjs(timeRange[1])

  if (!startTime.isValid() || !endTime.isValid()) {
    return {}
  }

  return {
    create_time_start: startTime.format('YYYY-MM-DD'),
    create_time_end: endTime.format('YYYY-MM-DD'),
  }
}

function getRiskValues(risks?: string[]): string[] {
  if (!Array.isArray(risks)) {
    return []
  }

  return risks
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().toUpperCase())
    .filter(Boolean)
}

export function getQueryLogOperatorAvatarText(operatorName: string): string {
  const normalizedName = operatorName.trim()
  return normalizedName.slice(0, 1) || '-'
}

function normalizeOperatorField(value?: string): string {
  return value?.trim() || ''
}

export function getMathLogOperatorDisplayInfo(params: {
  username?: string
  name?: string
  workNo?: string
}): MathLogOperatorDisplayInfo {
  const username = normalizeOperatorField(params.username)
  const name = normalizeOperatorField(params.name)
  const workNo = normalizeOperatorField(params.workNo)

  if (!username && !name && !workNo) {
    return {
      primaryText: '-',
      avatarStyle: WARNING_RECORD_OPERATOR_AVATAR_STYLE_ENUMS.INLINE,
    }
  }

  if (username && !name && !workNo) {
    return {
      primaryText: username,
      avatarStyle: WARNING_RECORD_OPERATOR_AVATAR_STYLE_ENUMS.INLINE,
    }
  }

  const primaryText =
    name && username && name !== username ? `${name}（${username}）` : name || username

  return {
    primaryText: primaryText || '-',
    secondaryText: workNo || undefined,
    avatarStyle: WARNING_RECORD_OPERATOR_AVATAR_STYLE_ENUMS.ROUND,
  }
}

export function getWarningRecordOperatorAvatarStyle(
  item: QueryLogItem
): WARNING_RECORD_OPERATOR_AVATAR_STYLE_ENUMS {
  return getMathLogOperatorDisplayInfo({
    username: item.username,
    name: item.name,
    workNo: item.sourceUserId,
  }).avatarStyle
}

export function getQueryLogRiskWarningValue(
  item: QueryLogItem
): QUERY_LOG_RISK_WARNING_ENUMS | undefined {
  const riskValues = getRiskValues(item.risk)
  if (riskValues.some((itemValue) => itemValue.includes('UNAUTHORIZED_DATA'))) {
    return QUERY_LOG_RISK_WARNING_ENUMS.UNAUTHORIZED_DATA
  }
  return undefined
}

export function getWarningRecordRiskWarningValue(
  item: WarningRecordItem
): WARNING_RECORD_RISK_WARNING_ENUMS | undefined {
  const riskValues = getRiskValues(item.risk)
  if (
    riskValues.some((itemValue) =>
      itemValue.includes('SENSITIVITY_ROLE_MISMATCH')
    )
  ) {
    return WARNING_RECORD_RISK_WARNING_ENUMS.SENSITIVITY_ROLE_MISMATCH
  }
  if (riskValues.some((itemValue) => itemValue.includes('UNAUTHORIZED_DATA'))) {
    return WARNING_RECORD_RISK_WARNING_ENUMS.UNAUTHORIZED_DATA
  }
  return undefined
}

export function getQueryLogRiskWarningLabel(
  riskWarning?: QUERY_LOG_RISK_WARNING_ENUMS
): string {
  if (riskWarning === QUERY_LOG_RISK_WARNING_ENUMS.UNAUTHORIZED_DATA) {
    return '无权限数据源/表/字段'
  }
  return '-'
}


export function getMathLogResultStatusLabel(resultStatus?: string): string {
  const normalizedResultStatus = resultStatus?.trim().toLowerCase() || ''

  if (
    normalizedResultStatus.includes('intercept') ||
    normalizedResultStatus.includes('block') ||
    normalizedResultStatus.includes('deny')
  ) {
    return '拦截'
  }
  if (
    normalizedResultStatus.includes('success') ||
    normalizedResultStatus.includes('pass')
  ) {
    return '成功'
  }
  if (normalizedResultStatus.includes('fail')) {
    return '失败'
  }

  return resultStatus?.trim() || '-'
}

export function getMathLogResultStatusDotClassName(
  resultStatus?: string
): string {
  const normalizedResultStatus = resultStatus?.trim().toLowerCase() || ''

  if (
    normalizedResultStatus.includes('intercept') ||
    normalizedResultStatus.includes('block') ||
    normalizedResultStatus.includes('deny')
  ) {
    return 'bg-[#FF7D00]'
  }
  if (
    normalizedResultStatus.includes('success') ||
    normalizedResultStatus.includes('pass')
  ) {
    return 'bg-[#00C74F]'
  }

  return 'bg-[#5F6873]'
}

export function getMathLogResultStatusTextClassName(
  resultStatus?: string
): string {
  const normalizedResultStatus = resultStatus?.trim().toLowerCase() || ''

  if (
    normalizedResultStatus.includes('intercept') ||
    normalizedResultStatus.includes('block') ||
    normalizedResultStatus.includes('deny')
  ) {
    return 'text-[#FF7D00]'
  }
  if (
    normalizedResultStatus.includes('success') ||
    normalizedResultStatus.includes('pass')
  ) {
    return 'text-[#00B42A]'
  }

  return 'text-[#5F6873]'
}

export function getMathLogDisplayTime(time?: string): string {
  return time?.trim() || '-'
}

export function getMathLogFeedbackText(
  liked?: number,
  remark?: string
): string {
  if (liked === 1) {
    return '点赞'
  }
  if (liked === 2) {
    return remark?.trim() ? `点踩 - ${remark.trim()}` : '点踩'
  }
  return '-'
}

export function getViolationRuleStatusLabel(
  status: VIOLATION_RULE_STATUS_ENUMS | boolean
): string {
  if (typeof status === 'boolean') {
    return status ? '启用' : '停用'
  }
  return status === VIOLATION_RULE_STATUS_ENUMS.ENABLED ? '启用' : '停用'
}

export function getViolationRuleStatusTextClassName(
  status: VIOLATION_RULE_STATUS_ENUMS | boolean
): string {
  if (typeof status === 'boolean') {
    return status ? 'text-[#165DFF]' : 'text-[#5F6873]'
  }
  return status === VIOLATION_RULE_STATUS_ENUMS.ENABLED
    ? 'text-[#165DFF]'
    : 'text-[#5F6873]'
}

export function matchesViolationRuleFilters(
  item: { ruleName: string; enabled?: boolean },
  filters: ViolationRuleFilterState
): boolean {
  const trimmedRuleName = filters.ruleName.trim()
  const matchesRuleName =
    trimmedRuleName.length === 0 || item.ruleName.includes(trimmedRuleName)
  const enabled = Boolean(item.enabled)

  if (filters.status === VIOLATION_RULE_FILTER_STATUS_ENUMS.ENABLED) {
    return matchesRuleName && enabled
  }
  if (filters.status === VIOLATION_RULE_FILTER_STATUS_ENUMS.DISABLED) {
    return matchesRuleName && !enabled
  }

  return matchesRuleName
}

export function getWarningRecordRiskWarningLabel(
  riskWarning?: WARNING_RECORD_RISK_WARNING_ENUMS
): string {
  if (riskWarning === WARNING_RECORD_RISK_WARNING_ENUMS.UNAUTHORIZED_DATA) {
    return '无权限数据源/表/字段'
  }
  if (
    riskWarning === WARNING_RECORD_RISK_WARNING_ENUMS.SENSITIVITY_ROLE_MISMATCH
  ) {
    return '敏感级别与角色不匹配'
  }
  return '-'
}

export function getWarningRecordRiskWarningTextClassName(): string {
  return 'text-[#FF7D00]'
}

export function getQueryLogResultStatusLabel(resultStatus?: string): string {
  return getMathLogResultStatusLabel(resultStatus)
}

export function getQueryLogResultStatusDotClassName(
  resultStatus?: string
): string {
  return getMathLogResultStatusDotClassName(resultStatus)
}

export function getWarningRecordResultStatusLabel(
  resultStatus?: string
): string {
  return getMathLogResultStatusLabel(resultStatus)
}

export function getWarningRecordResultStatusTextClassName(
  resultStatus?: string
): string {
  return getMathLogResultStatusTextClassName(resultStatus)
}

export function getWarningRecordResultStatusDotClassName(
  resultStatus?: string
): string {
  return getMathLogResultStatusDotClassName(resultStatus)
}
