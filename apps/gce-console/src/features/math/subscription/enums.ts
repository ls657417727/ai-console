/**
 * 订阅页 Tab 枚举。
 */
export enum SUBSCRIPTION_TABS_ENUMS {
  QUALITY_QUERY = 'QUALITY_QUERY', // 优质查询
  SCHEDULED_TASK = 'SCHEDULED_TASK', // 定时任务
}

/**
 * 优质查询状态枚举。
 */
export enum QUALITY_QUERY_STATUS_ENUMS {
  ABNORMAL_INTERRUPT = 'ABNORMAL_INTERRUPT', // 异常中断
  SUCCESS = 'SUCCESS', // 成功
}

/**
 * 优质查询风险预警枚举。
 */
export enum QUALITY_QUERY_RISK_WARNING_ENUMS {
  NONE = 'NONE', // 无预警
}

/**
 * 优质查询用户反馈枚举。
 */
export enum QUALITY_QUERY_FEEDBACK_ENUMS {
  LIKE = 'LIKE', // 点赞
}

/**
 * 优质查询是否解决枚举。
 */
export enum QUALITY_QUERY_SOLVED_ENUMS {
  SOLVED = 1, // 已解决
  UNSOLVED = 2, // 未解决
  UNREVIEWED = 0, // 未评价
}

/**
 * 优质查询状态筛选枚举。
 */
export enum QUALITY_QUERY_FILTER_STATUS_ENUMS {
  ALL = 'ALL', // 全部
}

/**
 * 定时任务状态枚举。
 */
export enum SCHEDULED_TASK_STATUS_ENUMS {
  ENABLED = 1, // 启用
  DISABLED = 0, // 停用
}

/**
 * 定时任务状态筛选枚举。
 */
export enum SCHEDULED_TASK_FILTER_STATUS_ENUMS {
  ALL = 'ALL', // 全部
  ENABLED = 'ENABLED', // 启用
  DISABLED = 'DISABLED', // 停用
}

/**
 * 定时任务日志执行状态枚举。
 */
export enum SCHEDULED_TASK_LOG_EXECUTION_STATUS_ENUMS {
  NORMAL = 'NORMAL', // 正常
  ABNORMAL = 'ABNORMAL', // 异常
}

export const SUBSCRIPTION_TAB_ITEMS = [
  { value: SUBSCRIPTION_TABS_ENUMS.QUALITY_QUERY, label: '优质查询' },
  { value: SUBSCRIPTION_TABS_ENUMS.SCHEDULED_TASK, label: '定时任务' },
] as const

export const QUALITY_QUERY_FILTER_STATUS_OPTIONS = [
  { value: QUALITY_QUERY_FILTER_STATUS_ENUMS.ALL, label: '用户反馈' },
  { value: QUALITY_QUERY_SOLVED_ENUMS.SOLVED, label: '已解决' },
  { value: QUALITY_QUERY_SOLVED_ENUMS.UNSOLVED, label: '未解决' },
  { value: QUALITY_QUERY_SOLVED_ENUMS.UNREVIEWED, label: '未评价' },
] as const

export const SCHEDULED_TASK_FILTER_STATUS_OPTIONS = [
  { value: SCHEDULED_TASK_FILTER_STATUS_ENUMS.ALL, label: '状态' },
  { value: SCHEDULED_TASK_FILTER_STATUS_ENUMS.ENABLED, label: '启用' },
  { value: SCHEDULED_TASK_FILTER_STATUS_ENUMS.DISABLED, label: '停用' },
] as const
