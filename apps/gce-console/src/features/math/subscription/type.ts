import type { HighQualityQueryOut } from '@/servers'
import type {
  QUALITY_QUERY_FEEDBACK_ENUMS,
  QUALITY_QUERY_FILTER_STATUS_ENUMS,
  QUALITY_QUERY_RISK_WARNING_ENUMS,
  QUALITY_QUERY_SOLVED_ENUMS,
  QUALITY_QUERY_STATUS_ENUMS,
  SCHEDULED_TASK_FILTER_STATUS_ENUMS,
  SCHEDULED_TASK_STATUS_ENUMS,
  SUBSCRIPTION_TABS_ENUMS,
} from './enums'

/**
 * 优质查询接口单行数据结构。
 */
export type QualityQueryRecord = HighQualityQueryOut

/**
 * 优质查询列表单行数据结构。
 */
export interface QualityQueryItem {
  id: string
  operatorName: string
  operatorId: string
  sessionName: string
  riskWarning: QUALITY_QUERY_RISK_WARNING_ENUMS
  status: QUALITY_QUERY_STATUS_ENUMS
  time: string
  feedback: QUALITY_QUERY_FEEDBACK_ENUMS
}

/**
 * 优质查询筛选状态结构。
 */
export interface QualityQueryFilterState {
  chatTitle: string
  solved: QUALITY_QUERY_FILTER_STATUS_ENUMS | QUALITY_QUERY_SOLVED_ENUMS
}

/**
 * 定时任务单行数据结构。
 */
export interface ScheduledTaskItem {
  id: number
  taskName: string
  sessionParams: string
  cronExpression: string
  cronDescription: string
  subscriptionCount: number
  createdTime: string
  status: SCHEDULED_TASK_STATUS_ENUMS
}

/**
 * 定时任务筛选状态结构。
 */
export interface ScheduledTaskFilterState {
  ruleName: string
  status: SCHEDULED_TASK_FILTER_STATUS_ENUMS
}

/**
 * 定时任务日志详情数据结构。
 */
export interface ScheduledTaskLogDetailItem {
  taskId: number
  taskName: string
  executionStatus: string
  cronExpression: string
  cronDescription: string
  agentName: string
  sessionParams: string
  startedTime: string
  interpretedTime: string
  executionScript: string
  exceptionMessage: string
}

/**
 * 定时任务订阅成员结构。
 */
export interface ScheduledTaskSubscriberItem {
  id: string
  operatorName: string
  operatorId: string
  time: string
}

/**
 * 页面 tab 状态结构。
 */
export interface SubscriptionTabState {
  activeTab: SUBSCRIPTION_TABS_ENUMS
}

/**
 * 定时任务详情 Date 页签单行数据结构。
 */
export interface ScheduledTaskDetailDateItem {
  id: string
  appCode: string
  usageCount: string
}
