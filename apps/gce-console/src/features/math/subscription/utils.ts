import type { TableFormSearchConfig } from '@/components/table/table-form-search'
import {
  QUALITY_QUERY_FILTER_STATUS_OPTIONS,
  QUALITY_QUERY_FILTER_STATUS_ENUMS,
  QUALITY_QUERY_SOLVED_ENUMS,
  SCHEDULED_TASK_FILTER_STATUS_ENUMS,
  SCHEDULED_TASK_FILTER_STATUS_OPTIONS,
  SCHEDULED_TASK_STATUS_ENUMS,
} from './enums'
import type {
  QualityQueryFilterState,
  ScheduledTaskFilterState,
} from './type'

/**
 * 获取优质查询默认筛选值。
 * @returns 默认筛选对象。
 */
export function getDefaultQualityQueryFilters(): QualityQueryFilterState {
  return {
    chatTitle: '',
    solved: QUALITY_QUERY_FILTER_STATUS_ENUMS.ALL,
  }
}

/**
 * 获取优质查询筛选表单配置。
 * @returns SearchForm 所需配置。
 */
export function getQualityQuerySearchFormOptions(): TableFormSearchConfig<QualityQueryFilterState> {
  return {
    searchFields: [
      {
        key: 'chatTitle',
        type: 'input',
        placeholder: '会话名称',
        itemWidth: 180,
      },
      {
        key: 'solved',
        type: 'select',
        placeholder: '用户反馈',
        options: QUALITY_QUERY_FILTER_STATUS_OPTIONS.map((option) => ({
          value: option.value,
          label: option.label,
        })),
        defaultValue: QUALITY_QUERY_FILTER_STATUS_ENUMS.ALL,
        itemWidth: 180,
      },
    ],
  }
}

/**
 * 归一化优质查询筛选条件。
 * @param values 搜索表单原始值。
 * @returns 与接口参数对齐的筛选状态。
 */
export function normalizeQualityQueryFilters(
  values: Record<string, unknown>
): QualityQueryFilterState {
  const chatTitle =
    typeof values.chatTitle === 'string' ? values.chatTitle.trim() : ''
  if (
    values.solved === QUALITY_QUERY_SOLVED_ENUMS.SOLVED ||
    values.solved === '1'
  ) {
    return {
      chatTitle,
      solved: QUALITY_QUERY_SOLVED_ENUMS.SOLVED,
    }
  }
  if (
    values.solved === QUALITY_QUERY_SOLVED_ENUMS.UNSOLVED ||
    values.solved === '2'
  ) {
    return {
      chatTitle,
      solved: QUALITY_QUERY_SOLVED_ENUMS.UNSOLVED,
    }
  }
  if (
    values.solved === QUALITY_QUERY_SOLVED_ENUMS.UNREVIEWED ||
    values.solved === '0'
  ) {
    return {
      chatTitle,
      solved: QUALITY_QUERY_SOLVED_ENUMS.UNREVIEWED,
    }
  }
  return {
    chatTitle,
    solved: getDefaultQualityQueryFilters().solved,
  }
}

/**
 * 获取优质查询 solved 接口参数。
 * @param solved 当前筛选值。
 * @returns 接口需要的 solved 参数，全部时返回 `undefined`。
 */
export function getQualityQuerySolvedParam(
  solved: QualityQueryFilterState['solved']
): number | undefined {
  if (solved === QUALITY_QUERY_SOLVED_ENUMS.SOLVED) {
    return QUALITY_QUERY_SOLVED_ENUMS.SOLVED
  }
  if (solved === QUALITY_QUERY_SOLVED_ENUMS.UNSOLVED) {
    return QUALITY_QUERY_SOLVED_ENUMS.UNSOLVED
  }
  if (solved === QUALITY_QUERY_SOLVED_ENUMS.UNREVIEWED) {
    return QUALITY_QUERY_SOLVED_ENUMS.UNREVIEWED
  }
  return undefined
}

/**
 * 获取优质查询用户反馈文案。
 * @param solved 后端 solved 原值。
 * @returns 用户反馈展示文案。
 */
export function getQualityQuerySolvedLabel(solved?: number): string {
  if (solved === QUALITY_QUERY_SOLVED_ENUMS.SOLVED) {
    return '已解决'
  }
  if (solved === QUALITY_QUERY_SOLVED_ENUMS.UNSOLVED) {
    return '未解决'
  }
  if (solved === QUALITY_QUERY_SOLVED_ENUMS.UNREVIEWED) {
    return '未评价'
  }
  return '-'
}

/**
 * 获取操作人员头像文字。
 * @param operatorName 操作人员名称。
 * @returns 头像显示字符。
 */
export function getOperatorAvatarText(operatorName: string): string {
  const normalizedName = operatorName.trim()
  return normalizedName.slice(0, 1) || '-'
}

/**
 * 获取定时任务默认筛选值。
 * @returns 默认筛选对象。
 */
export function getDefaultScheduledTaskFilters(): ScheduledTaskFilterState {
  return {
    ruleName: '',
    status: SCHEDULED_TASK_FILTER_STATUS_ENUMS.ALL,
  }
}

/**
 * 获取定时任务筛选表单配置。
 * @returns SearchForm 所需配置。
 */
export function getScheduledTaskSearchFormOptions(): TableFormSearchConfig<ScheduledTaskFilterState> {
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
        options: SCHEDULED_TASK_FILTER_STATUS_OPTIONS.map((option) => ({
          value: option.value,
          label: option.label,
        })),
        defaultValue: SCHEDULED_TASK_FILTER_STATUS_ENUMS.ALL,
        itemWidth: 180,
      },
    ],
  }
}

/**
 * 获取定时任务状态查询参数。
 * @param status 当前筛选值。
 * @returns 接口需要的 status 参数。
 */
export function getScheduledTaskStatusParam(
  status: ScheduledTaskFilterState['status']
): number | undefined {
  if (status === SCHEDULED_TASK_FILTER_STATUS_ENUMS.ENABLED) {
    return SCHEDULED_TASK_STATUS_ENUMS.ENABLED
  }
  if (status === SCHEDULED_TASK_FILTER_STATUS_ENUMS.DISABLED) {
    return SCHEDULED_TASK_STATUS_ENUMS.DISABLED
  }
  return undefined
}

/**
 * 获取定时任务状态文案。
 * @param status 定时任务状态枚举值。
 * @returns 状态展示文案。
 */
export function getScheduledTaskStatusLabel(
  status: number
): string {
  if (status === SCHEDULED_TASK_STATUS_ENUMS.ENABLED) {
    return '启用'
  }
  return '停用'
}

/**
 * 获取定时任务状态圆点颜色类名。
 * @param status 定时任务状态枚举值。
 * @returns 状态圆点的 Tailwind 类名。
 */
export function getScheduledTaskStatusDotClassName(
  status: number
): string {
  if (status === SCHEDULED_TASK_STATUS_ENUMS.ENABLED) {
    return 'bg-[#00C74F]'
  }
  return 'bg-[#FEA400]'
}

/**
 * 获取定时任务日志执行状态文案。
 * @param status 执行状态。
 * @returns 状态展示文案。
 */
export function getScheduledTaskLogExecutionStatusLabel(
  status?: string
): string {
  const normalizedStatus = status?.trim().toUpperCase() || ''
  if (
    normalizedStatus === 'SUCCESS' ||
    normalizedStatus === 'SUCCEEDED' ||
    normalizedStatus === 'DONE' ||
    normalizedStatus === 'NORMAL'
  ) {
    return '正常'
  }
  return '异常'
}

/**
 * 获取定时任务日志执行状态圆点颜色。
 * @param status 执行状态。
 * @returns 状态圆点的 Tailwind 类名。
 */
export function getScheduledTaskLogExecutionStatusDotClassName(
  status?: string
): string {
  const normalizedStatus = status?.trim().toUpperCase() || ''
  if (
    normalizedStatus === 'SUCCESS' ||
    normalizedStatus === 'SUCCEEDED' ||
    normalizedStatus === 'DONE' ||
    normalizedStatus === 'NORMAL'
  ) {
    return 'bg-[#00C74F]'
  }
  return 'bg-[#FE4D4F]'
}
