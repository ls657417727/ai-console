import dayjs from 'dayjs'
import {
  MATH_LOG_DETAIL_CRON_DIALOG_MODE_ENUMS,
  MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS,
  MATH_LOG_DETAIL_CRON_DIALOG_TAB_ITEMS,
  MATH_LOG_DETAIL_RESULT_TAB_ENUMS,
  MATH_LOG_DETAIL_SOURCE_TYPE_ENUMS,
} from '../enums'
import type {
  MathLogDetailApiData,
  MathLogDetailConversationModule,
  MathLogDetailCronDialogState,
  MathLogDetailCronPreviewItem,
  MathLogDetailMessage,
  MathLogDetailScheduledTaskTarget,
  MathLogDetailSubscriptionSelection,
  SaveScheduledTaskFormState,
} from '../type'
import {
  getMathLogDetailMessageSql,
  getMathLogDetailMessageText,
  hasMathLogDetailRenderableContent,
  isMathLogDetailUserMessage,
} from './message-adapter'

const DEFAULT_GENERATED_CRON_EXPRESSION = '0 0 9 * * ?'

/**
 * 获取详情页用于存定时任务弹窗的会话参数文案。
 * @param detail 详情接口数据。
 * @returns 会话参数文案。
 */
export function getMathLogDetailSessionParams(
  detail: MathLogDetailApiData
): string {
  const question = detail.question?.trim()
  if (question) {
    return question
  }

  const queryContent = detail.queryContent?.trim()
  if (queryContent) {
    return queryContent
  }

  const sessionName = detail.sessionName?.trim()
  if (sessionName) {
    return sessionName
  }

  return detail.sessionId
}

/**
 * 获取当前模块对应的定时任务目标数据。
 * @param detail 详情接口数据。
 * @param conversationModule 当前一问一答模块。
 * @returns 当前目标；无 SQL 时返回 null。
 */
export function getMathLogDetailScheduledTaskTarget(
  detail: MathLogDetailApiData,
  conversationModule: MathLogDetailConversationModule
): MathLogDetailScheduledTaskTarget | null {
  const sqlText = getMathLogDetailMessageSql(conversationModule.answer)
  if (!sqlText) {
    return null
  }

  const questionText = conversationModule.question
    ? getMathLogDetailMessageText(conversationModule.question)
    : getMathLogDetailSessionParams(detail)

  return {
    messageId: conversationModule.answer.messageId,
    questionText: questionText || getMathLogDetailSessionParams(detail),
    sqlText,
  }
}

/**
 * 获取单条聊天消息的稳定标识。
 * @param message 单条聊天消息。
 * @returns 消息标识。
 */
export function getMathLogDetailMessageId(
  message: MathLogDetailMessage
): string {
  return String(message.messageId)
}

/**
 * 判断消息是否可作为详情区绑定目标。
 * @param message 单条聊天消息。
 * @returns 是否为可绑定的助手消息。
 */
function isMathLogDetailTargetCandidate(
  message: MathLogDetailMessage
): boolean {
  const category = message.category || ''

  return (
    !isMathLogDetailUserMessage(message)
    && hasMathLogDetailRenderableContent(message)
    && !['divider', 'separator', 'guide'].includes(category)
  )
}

/**
 * 获取详情区应该绑定到哪条聊天消息。
 * @param chatHistory 聊天消息历史。
 * @param messageId 当前详情关联的消息 ID。
 * @returns 目标消息 ID。
 */
export function getMathLogDetailTargetMessageId(
  chatHistory: MathLogDetailMessage[] = [],
  messageId?: string
): string | undefined {
  const normalizedMessageId = messageId?.trim()

  if (normalizedMessageId) {
    const matchedMessage = chatHistory.find((message) => (
      isMathLogDetailTargetCandidate(message)
      && getMathLogDetailMessageId(message) === normalizedMessageId
    ))
    if (matchedMessage) {
      return getMathLogDetailMessageId(matchedMessage)
    }
  }

  for (let index = chatHistory.length - 1; index >= 0; index -= 1) {
    const message = chatHistory[index]
    if (isMathLogDetailTargetCandidate(message)) {
      return getMathLogDetailMessageId(message)
    }
  }

  return undefined
}

/**
 * 根据来源类型获取详情页来源文案。
 * @param sourceType 详情来源类型。
 * @returns 来源文案。
 */
export function getMathLogDetailSourceLabel(
  sourceType?: MATH_LOG_DETAIL_SOURCE_TYPE_ENUMS
): string {
  if (sourceType === MATH_LOG_DETAIL_SOURCE_TYPE_ENUMS.WARNING_RECORD) {
    return '预警记录'
  }
  if (sourceType === MATH_LOG_DETAIL_SOURCE_TYPE_ENUMS.QUERY_LOG) {
    return '问数日志'
  }
  return '日志详情'
}

/**
 * 判断结果区当前是否展示 Date 页签。
 * @param activeResultTab 当前结果区页签。
 * @returns 是否为 Date 页签。
 */
export function isDateResultTab(
  activeResultTab: MATH_LOG_DETAIL_RESULT_TAB_ENUMS
): boolean {
  return activeResultTab === MATH_LOG_DETAIL_RESULT_TAB_ENUMS.DATE
}

/**
 * 获取存为定时任务弹窗的初始表单值。
 * @returns 初始表单值。
 */
export function getScheduledTaskDialogInitialFormState(): SaveScheduledTaskFormState {
  return {
    taskName: '',
    cronExpression: '',
    cronDescription: '',
  }
}

/**
 * 获取弹窗中“生成”按钮填充的默认 Cron 表达式。
 * @returns 默认 Cron 表达式。
 */
export function getGeneratedScheduledTaskCronExpression(): string {
  return DEFAULT_GENERATED_CRON_EXPRESSION
}

/**
 * 根据 Cron 表达式生成解释文案。
 * @param cronExpression Cron 表达式。
 * @returns Cron 解释文案。
 */
export function getScheduledTaskCronDescription(
  cronExpression: string
): string {
  const normalizedCronExpression = cronExpression.trim()

  if (normalizedCronExpression.length === 0) {
    return ''
  }

  if (normalizedCronExpression === '0 0 9 * * ?') {
    return '每天 09:00 执行'
  }

  if (normalizedCronExpression === '0 0 0 * * ?') {
    return '每天 00:00 执行'
  }

  if (normalizedCronExpression === '0 0/30 * * * ?') {
    return '每 30 分钟执行一次'
  }

  return '自定义 Cron 表达式'
}

/**
 * 获取修改订阅弹窗的默认选择值。
 * @returns 默认选择值。
 */
export function getDefaultMathLogDetailSubscriptionSelection(): MathLogDetailSubscriptionSelection {
  return {
    orgUserIds: [],
    orgIds: [],
    labelIds: [],
  }
}

/**
 * 获取当前订阅范围已选总数。
 * @param selection 当前选择结果。
 * @returns 已选总数。
 */
export function getMathLogDetailSubscriptionSelectionCount(
  selection: MathLogDetailSubscriptionSelection
): number {
  return (
    selection.orgUserIds.length +
    selection.orgIds.length +
    selection.labelIds.length
  )
}

/**
 * 获取 Cron 弹窗初始状态。
 * @returns 初始状态。
 */
export function getMathLogDetailCronDialogInitialState(): MathLogDetailCronDialogState {
  return {
    activeTab: MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.SECOND,
    mode: MATH_LOG_DETAIL_CRON_DIALOG_MODE_ENUMS.WILDCARD,
    rangeStart: '0',
    rangeEnd: '1',
    intervalStart: '0',
    intervalStep: '1',
    specificValue: '0',
  }
}

/**
 * 获取 Cron 弹窗指定值选项。
 * @returns 指定值选项列表。
 */
export function getMathLogDetailCronSpecificOptions(): {
  label: string
  value: string
}[] {
  return Array.from({ length: 60 }, (_, index) => ({
    label: `${index}`,
    value: `${index}`,
  }))
}

/**
 * 获取 Cron 字段允许的最大值。
 * @param activeTab 当前页签。
 * @returns 当前字段允许的最大值。
 */
function getMathLogDetailCronFieldMaxValue(
  activeTab: MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS
): number {
  if (
    activeTab === MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.SECOND ||
    activeTab === MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.MINUTE
  ) {
    return 59
  }

  if (activeTab === MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.HOUR) {
    return 23
  }

  if (activeTab === MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.DAY) {
    return 31
  }

  if (activeTab === MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.WEEK) {
    return 7
  }

  if (activeTab === MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.MONTH) {
    return 12
  }

  return 2099
}

/**
 * 解析并裁剪 Cron 数字输入值。
 * @param rawValue 原始输入值。
 * @param minimum 最小值。
 * @param maximum 最大值。
 * @param fallbackValue 兜底值。
 * @returns 裁剪后的数值。
 */
function getNormalizedCronNumericValue(
  rawValue: string,
  minimum: number,
  maximum: number,
  fallbackValue: number
): number {
  const parsedValue = Number.parseInt(rawValue, 10)

  if (Number.isNaN(parsedValue)) {
    return fallbackValue
  }

  if (parsedValue < minimum) {
    return minimum
  }

  if (parsedValue > maximum) {
    return maximum
  }

  return parsedValue
}

/**
 * 获取 Cron 候选时间的步进单位。
 * @param activeTab 当前页签。
 * @returns 候选时间步进单位。
 */
function getMathLogDetailCronStepUnit(
  activeTab: MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS
): dayjs.ManipulateType {
  if (activeTab === MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.SECOND) {
    return 'second'
  }

  if (activeTab === MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.MINUTE) {
    return 'minute'
  }

  if (activeTab === MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.HOUR) {
    return 'hour'
  }

  if (
    activeTab === MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.DAY ||
    activeTab === MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.WEEK
  ) {
    return 'day'
  }

  if (activeTab === MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.MONTH) {
    return 'month'
  }

  return 'year'
}

/**
 * 获取 Cron 候选时间的起点。
 * @param activeTab 当前页签。
 * @returns 候选时间起点。
 */
function getMathLogDetailCronCandidateStart(
  activeTab: MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS
): dayjs.Dayjs {
  const currentTime = dayjs()

  if (activeTab === MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.SECOND) {
    return currentTime.add(1, 'second').millisecond(0)
  }

  if (activeTab === MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.MINUTE) {
    return currentTime.add(1, 'minute').second(0).millisecond(0)
  }

  if (activeTab === MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.HOUR) {
    return currentTime.add(1, 'hour').minute(0).second(0).millisecond(0)
  }

  if (
    activeTab === MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.DAY ||
    activeTab === MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.WEEK
  ) {
    return currentTime.add(1, 'day').hour(0).minute(0).second(0).millisecond(0)
  }

  if (activeTab === MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.MONTH) {
    return currentTime
      .add(1, 'month')
      .date(1)
      .hour(0)
      .minute(0)
      .second(0)
      .millisecond(0)
  }

  return currentTime
    .add(1, 'year')
    .month(0)
    .date(1)
    .hour(0)
    .minute(0)
    .second(0)
    .millisecond(0)
}

/**
 * 获取候选时间在当前页签下对应的字段值。
 * @param activeTab 当前页签。
 * @param candidateTime 候选时间。
 * @returns 字段值。
 */
function getMathLogDetailCronCandidateFieldValue(
  activeTab: MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS,
  candidateTime: dayjs.Dayjs
): number {
  if (activeTab === MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.SECOND) {
    return candidateTime.second()
  }

  if (activeTab === MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.MINUTE) {
    return candidateTime.minute()
  }

  if (activeTab === MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.HOUR) {
    return candidateTime.hour()
  }

  if (activeTab === MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.DAY) {
    return candidateTime.date()
  }

  if (activeTab === MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.WEEK) {
    const dayValue = candidateTime.day()
    return dayValue === 0 ? 7 : dayValue
  }

  if (activeTab === MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.MONTH) {
    return candidateTime.month() + 1
  }

  return candidateTime.year()
}

/**
 * 判断候选时间是否命中当前 Cron 配置。
 * @param cronDialogState Cron 弹窗状态。
 * @param candidateTime 候选时间。
 * @returns 是否命中。
 */
function isMatchedMathLogDetailCronCandidateTime(
  cronDialogState: MathLogDetailCronDialogState,
  candidateTime: dayjs.Dayjs
): boolean {
  const currentFieldValue = getMathLogDetailCronCandidateFieldValue(
    cronDialogState.activeTab,
    candidateTime
  )
  const fieldMaximum = getMathLogDetailCronFieldMaxValue(
    cronDialogState.activeTab
  )

  if (
    cronDialogState.mode === MATH_LOG_DETAIL_CRON_DIALOG_MODE_ENUMS.WILDCARD
  ) {
    return true
  }

  if (cronDialogState.mode === MATH_LOG_DETAIL_CRON_DIALOG_MODE_ENUMS.RANGE) {
    const rangeStart = getNormalizedCronNumericValue(
      cronDialogState.rangeStart,
      0,
      fieldMaximum,
      0
    )
    const rangeEnd = getNormalizedCronNumericValue(
      cronDialogState.rangeEnd,
      0,
      fieldMaximum,
      Math.max(rangeStart, 1)
    )

    return (
      currentFieldValue >= Math.min(rangeStart, rangeEnd) &&
      currentFieldValue <= Math.max(rangeStart, rangeEnd)
    )
  }

  if (
    cronDialogState.mode === MATH_LOG_DETAIL_CRON_DIALOG_MODE_ENUMS.INTERVAL
  ) {
    const intervalStart = getNormalizedCronNumericValue(
      cronDialogState.intervalStart,
      0,
      fieldMaximum,
      0
    )
    const intervalStep = getNormalizedCronNumericValue(
      cronDialogState.intervalStep,
      1,
      fieldMaximum || 1,
      1
    )

    return (
      currentFieldValue >= intervalStart &&
      (currentFieldValue - intervalStart) % intervalStep === 0
    )
  }

  const specificValue = getNormalizedCronNumericValue(
    cronDialogState.specificValue,
    0,
    fieldMaximum,
    0
  )
  return currentFieldValue === specificValue
}

/**
 * 根据当前 Cron 配置生成最近 5 次运行时间。
 * @param cronDialogState Cron 弹窗状态。
 * @returns 最近 5 次运行时间列表。
 */
export function getMathLogDetailCronRecentRunTimes(
  cronDialogState: MathLogDetailCronDialogState
): string[] {
  const runTimes: string[] = []
  const stepUnit = getMathLogDetailCronStepUnit(cronDialogState.activeTab)
  let candidateTime = getMathLogDetailCronCandidateStart(
    cronDialogState.activeTab
  )
  let safeGuard = 0

  while (runTimes.length < 5 && safeGuard < 2000) {
    if (
      isMatchedMathLogDetailCronCandidateTime(cronDialogState, candidateTime)
    ) {
      runTimes.push(candidateTime.format('YYYY-MM-DD HH:mm:ss'))
    }

    candidateTime = candidateTime.add(1, stepUnit)
    safeGuard += 1
  }

  return runTimes
}

/**
 * 获取 Cron 弹窗当前页签的单位文案。
 * @param activeTab 当前页签。
 * @returns 单位文案。
 */
export function getMathLogDetailCronTabLabel(
  activeTab: MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS
): string {
  const matchedItem = MATH_LOG_DETAIL_CRON_DIALOG_TAB_ITEMS.find(
    (item) => item.value === activeTab
  )
  return matchedItem?.label || '秒'
}

/**
 * 获取 Cron 弹窗当前页签支持的通配符说明。
 * @param activeTab 当前页签。
 * @returns 通配符说明。
 */
export function getMathLogDetailCronWildcardText(
  activeTab: MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS
): string {
  const unitLabel = getMathLogDetailCronTabLabel(activeTab)
  return `${unitLabel}，允许的通配符[，-*/`
}

/**
 * 根据当前配置生成 Cron 当前单位的值。
 * @param cronDialogState Cron 弹窗状态。
 * @returns 当前单位值。
 */
export function getMathLogDetailCronSegmentValue(
  cronDialogState: MathLogDetailCronDialogState
): string {
  if (
    cronDialogState.mode === MATH_LOG_DETAIL_CRON_DIALOG_MODE_ENUMS.WILDCARD
  ) {
    return '*'
  }

  if (cronDialogState.mode === MATH_LOG_DETAIL_CRON_DIALOG_MODE_ENUMS.RANGE) {
    return `${cronDialogState.rangeStart}-${cronDialogState.rangeEnd}`
  }

  if (
    cronDialogState.mode === MATH_LOG_DETAIL_CRON_DIALOG_MODE_ENUMS.INTERVAL
  ) {
    return `${cronDialogState.intervalStart}/${cronDialogState.intervalStep}`
  }

  return cronDialogState.specificValue
}

/**
 * 根据当前配置生成 Cron 预览单元。
 * @param cronDialogState Cron 弹窗状态。
 * @returns 预览单元列表。
 */
export function getMathLogDetailCronPreviewItems(
  cronDialogState: MathLogDetailCronDialogState
): MathLogDetailCronPreviewItem[] {
  const currentSegmentValue = getMathLogDetailCronSegmentValue(cronDialogState)
  const segmentMap: Record<MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS, string> = {
    [MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.SECOND]: currentSegmentValue,
    [MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.MINUTE]: '0',
    [MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.HOUR]: '0',
    [MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.DAY]: '*',
    [MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.WEEK]: '?',
    [MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.MONTH]: '*',
    [MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.YEAR]: '',
  }

  if (
    cronDialogState.activeTab !== MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.SECOND
  ) {
    segmentMap[MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.SECOND] = '0'
    segmentMap[cronDialogState.activeTab] = currentSegmentValue
  }

  if (cronDialogState.activeTab === MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.DAY) {
    segmentMap[MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.WEEK] = '?'
  }

  if (
    cronDialogState.activeTab === MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.WEEK
  ) {
    segmentMap[MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.DAY] = '?'
  }

  return MATH_LOG_DETAIL_CRON_DIALOG_TAB_ITEMS.map((item) => ({
    id: item.value,
    label: item.label,
    value: segmentMap[item.value] || '',
  }))
}

/**
 * 根据当前配置生成 Cron 表达式。
 * @param cronDialogState Cron 弹窗状态。
 * @returns Cron 表达式。
 */
export function getMathLogDetailCronExpression(
  cronDialogState: MathLogDetailCronDialogState
): string {
  return getMathLogDetailCronPreviewItems(cronDialogState)
    .map((item) => item.value || '')
    .join(' ')
    .trim()
}

/**
 * 根据当前配置生成 Cron 解释文案。
 * @param cronDialogState Cron 弹窗状态。
 * @returns Cron 解释文案。
 */
export function getMathLogDetailCronDescription(
  cronDialogState: MathLogDetailCronDialogState
): string {
  const unitLabel = getMathLogDetailCronTabLabel(cronDialogState.activeTab)

  if (
    cronDialogState.mode === MATH_LOG_DETAIL_CRON_DIALOG_MODE_ENUMS.WILDCARD
  ) {
    return `每${unitLabel}执行一次`
  }

  if (cronDialogState.mode === MATH_LOG_DETAIL_CRON_DIALOG_MODE_ENUMS.RANGE) {
    return `每次在 ${cronDialogState.rangeStart}-${cronDialogState.rangeEnd}${unitLabel}范围内执行`
  }

  if (
    cronDialogState.mode === MATH_LOG_DETAIL_CRON_DIALOG_MODE_ENUMS.INTERVAL
  ) {
    return `从 ${cronDialogState.intervalStart}${unitLabel}开始，每 ${cronDialogState.intervalStep}${unitLabel}执行一次`
  }

  return `在指定${unitLabel} ${cronDialogState.specificValue} 执行`
}
