import type {
  AISQLBlacklistVO,
  AISQLLogDetailResponse,
  AISQLLogVO,
  AISQLRuleVO,
} from '@/servers'
import type {
  ChatChartColumn,
  ChatChartPayload,
  ChatChartTableRow,
} from '@/components/chat-chart'
import type {
  MATH_LOG_DETAIL_CRON_DIALOG_MODE_ENUMS,
  MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS,
  MATH_LOG_DETAIL_SOURCE_TYPE_ENUMS,
  MATH_LOG_TABS_ENUMS,
  QUERY_LOG_FILTER_RISK_WARNING_ENUMS,
  QUERY_LOG_RESULT_STATUS_ENUMS,
  QUERY_LOG_RISK_WARNING_ENUMS,
  VIOLATION_RULE_FILTER_STATUS_ENUMS,
  VIOLATION_RULE_STATUS_ENUMS,
  WARNING_RECORD_OPERATOR_AVATAR_STYLE_ENUMS,
  WARNING_RECORD_FILTER_RISK_WARNING_ENUMS,
  WARNING_RECORD_RESULT_STATUS_ENUMS,
  WARNING_RECORD_RISK_WARNING_ENUMS,
} from './enums'

/**
 * 违规规则单行数据结构。
 */
export type ViolationRuleItem = AISQLRuleVO & {
  judgmentLogic?: string
  status?: VIOLATION_RULE_STATUS_ENUMS
}

/**
 * 违规规则筛选条件结构。
 */
export interface ViolationRuleFilterState {
  ruleName: string
  status: VIOLATION_RULE_FILTER_STATUS_ENUMS
}

/**
 * 问数日志单行数据结构。
 */
export type QueryLogItem = AISQLLogVO & {
  operatorName?: string
  operatorId?: string
  riskWarning?: QUERY_LOG_RISK_WARNING_ENUMS
  time?: string
  feedback?: string
  resultStatus?: QUERY_LOG_RESULT_STATUS_ENUMS | string
}

/**
 * 加入黑名单弹窗组件参数结构。
 */
export interface AddBlacklistDialogProps {
  open: boolean
  logId?: number
  setOpen: (open: boolean) => void
  onSuccess?: () => void
}

/**
 * 存为定时任务弹窗表单结构。
 */
export interface SaveScheduledTaskFormState {
  taskName: string
  cronExpression: string
  cronDescription: string
}

/**
 * 存为定时任务弹窗组件参数结构。
 */
export interface SaveScheduledTaskDialogProps {
  open: boolean
  detail: MathLogDetailApiData
  target: MathLogDetailScheduledTaskTarget | null
  setOpen: (open: boolean) => void
}

/**
 * 订阅范围选择结果结构。
 */
export interface MathLogDetailSubscriptionSelection {
  orgUserIds: string[]
  orgIds: string[]
  labelIds: string[]
}

/**
 * 修改订阅弹窗组件参数结构。
 */
export interface ModifySubscriptionDialogProps {
  open: boolean
  selection: MathLogDetailSubscriptionSelection
  setOpen: (open: boolean) => void
  onConfirm: (selection: MathLogDetailSubscriptionSelection) => void
}

/**
 * Cron 弹窗配置状态结构。
 */
export interface MathLogDetailCronDialogState {
  activeTab: MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS
  mode: MATH_LOG_DETAIL_CRON_DIALOG_MODE_ENUMS
  rangeStart: string
  rangeEnd: string
  intervalStart: string
  intervalStep: string
  specificValue: string
}

/**
 * Cron 弹窗预览单元结构。
 */
export interface MathLogDetailCronPreviewItem {
  id: string
  label: string
  value: string
}

/**
 * Cron 表达式弹窗组件参数结构。
 */
export interface CronExpressionDialogProps {
  open: boolean
  setOpen: (open: boolean) => void
  onConfirm: (payload: { cronExpression: string; cronDescription: string }) => void
}

/**
 * 问数日志筛选条件结构。
 */
export interface QueryLogFilterState {
  keyword: string
  riskWarning: QUERY_LOG_FILTER_RISK_WARNING_ENUMS
  timeRange: string[]
}

/**
 * 预警记录单行数据结构。
 */
export type WarningRecordItem = AISQLLogVO & {
  operatorName?: string
  operatorId?: string
  riskWarning?: WARNING_RECORD_RISK_WARNING_ENUMS
  time?: string
  feedback?: string
  operatorAvatarStyle?: WARNING_RECORD_OPERATOR_AVATAR_STYLE_ENUMS
  resultStatus?: WARNING_RECORD_RESULT_STATUS_ENUMS | string
}

/**
 * 预警记录筛选条件结构。
 */
export interface WarningRecordFilterState {
  keyword: string
  agentName: string
  riskWarning: WARNING_RECORD_FILTER_RISK_WARNING_ENUMS
  timeRange: string[]
}

/**
 * 预警记录操作人员显示说明结构。
 */
export interface WarningRecordOperatorDisplayItem {
  id: string
  operatorName: string
  operatorId: string
  operatorAvatarStyle: WARNING_RECORD_OPERATOR_AVATAR_STYLE_ENUMS
  description: string
}

/**
 * 问数模块操作人员展示结构。
 */
export interface MathLogOperatorDisplayInfo {
  primaryText: string
  secondaryText?: string
  avatarStyle: WARNING_RECORD_OPERATOR_AVATAR_STYLE_ENUMS
}

/**
 * 黑名单单行数据结构。
 */
export type BlacklistItem = AISQLBlacklistVO
  & {
    operatorName?: string
    operatorId?: string
    operatorAvatarStyle?: WARNING_RECORD_OPERATOR_AVATAR_STYLE_ENUMS
    joinDescription?: string
    joinedByOperatorName?: string
    joinedByOperatorAvatarStyle?: WARNING_RECORD_OPERATOR_AVATAR_STYLE_ENUMS
    joinedTime?: string
  }

/**
 * 黑名单筛选条件结构。
 */
export interface BlacklistFilterState {
  keyword: string
  timeRange: string[]
}

/**
 * AI 问数日志页面 Tab 状态结构。
 */
export interface MathLogTabState {
  activeTab: MATH_LOG_TABS_ENUMS
}

/**
 * AI 问数日志详情路由搜索参数结构。
 */
export interface MathLogDetailSearchState {
  sourceType?: MATH_LOG_DETAIL_SOURCE_TYPE_ENUMS
  recordId?: number
}

/**
 * AI 问数日志详情消息元数据结构。
 */
export interface MathLogDetailMessageMeta {
  type?: string
  sender?: string
  liked?: number
  copied?: number
  source?: number
  remark?: string
}

/**
 * AI 问数日志详情文本消息块结构。
 */
export interface MathLogDetailTextMessageBlock {
  type: 'text'
  text?: string
  format?: string
}

/**
 * AI 问数日志详情可视化消息块结构。
 */
export interface MathLogDetailVisualizationMessageBlock {
  type: 'visualization'
  visualization?: ChatChartPayload | null
}

/**
 * AI 问数日志详情 SQL 消息块结构。
 */
export interface MathLogDetailSqlMessageBlock {
  type: 'sql'
  text?: string
  dialect?: string | null
}

/**
 * AI 问数日志详情表格消息块结构。
 */
export interface MathLogDetailTableMessageBlock {
  type: 'table'
  columns?: ChatChartColumn[] | null
  rows?: ChatChartTableRow[] | null
  total?: number
  truncated?: boolean
}

/**
 * AI 问数日志详情消息块结构。
 */
export type MathLogDetailMessageBlock =
  | MathLogDetailTextMessageBlock
  | MathLogDetailVisualizationMessageBlock
  | MathLogDetailSqlMessageBlock
  | MathLogDetailTableMessageBlock
  | {
      type?: string
      [key: string]: unknown
    }

/**
 * AI 问数日志详情消息结构。
 */
export interface MathLogDetailMessage {
  messageId: number
  isBot?: boolean
  category: string
  createdTime: string
  blocks?: MathLogDetailMessageBlock[]
  meta?: MathLogDetailMessageMeta
}

/**
 * AI 问数日志详情一问一答模块结构。
 */
export interface MathLogDetailConversationModule {
  id: string
  question?: MathLogDetailMessage
  answer: MathLogDetailMessage
}

/**
 * 存为定时任务当前选中的 SQL 回答目标结构。
 */
export interface MathLogDetailScheduledTaskTarget {
  messageId: number
  questionText: string
  sqlText: string
}

/**
 * AI 问数日志详情接口数据结构。
 */
export type MathLogDetailApiData = Omit<AISQLLogDetailResponse, 'chatHistory'> & {
  chatHistory?: MathLogDetailMessage[]
}
