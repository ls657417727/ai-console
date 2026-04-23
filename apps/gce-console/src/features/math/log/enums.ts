/**
 * AI 问数日志页面的 Tab 枚举。
 */
export enum MATH_LOG_TABS_ENUMS {
  VIOLATION_RULE = 'VIOLATION_RULE', // 违规规则
  QUERY_LOG = 'QUERY_LOG', // 问数日志
  WARNING_RECORD = 'WARNING_RECORD', // 预警记录
  BLACKLIST = 'BLACKLIST', // 黑名单
}

/**
 * AI 问数日志详情来源类型枚举。
 */
export enum MATH_LOG_DETAIL_SOURCE_TYPE_ENUMS {
  QUERY_LOG = 'QUERY_LOG', // 问数日志
  WARNING_RECORD = 'WARNING_RECORD', // 预警记录
}

/**
 * AI 问数日志详情结果区页签枚举。
 */
export enum MATH_LOG_DETAIL_RESULT_TAB_ENUMS {
  DATE = 'DATE', // 详情
  SQL = 'SQL', // SQL
}

/**
 * AI 问数日志详情可订阅范围页签枚举。
 */
export enum MATH_LOG_DETAIL_SUBSCRIPTION_RANGE_TAB_ENUMS {
  USER = 'USER', // 用户
  ORG = 'ORG', // 组织
  USER_TAG = 'USER_TAG', // 人员标签
}

/**
 * AI 问数日志详情 Cron 弹窗页签枚举。
 */
export enum MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS {
  SECOND = 'SECOND', // 秒
  MINUTE = 'MINUTE', // 分钟
  HOUR = 'HOUR', // 小时
  DAY = 'DAY', // 日
  WEEK = 'WEEK', // 周
  MONTH = 'MONTH', // 月
  YEAR = 'YEAR', // 年
}

/**
 * AI 问数日志详情 Cron 弹窗配置模式枚举。
 */
export enum MATH_LOG_DETAIL_CRON_DIALOG_MODE_ENUMS {
  WILDCARD = 'WILDCARD', // 通配符
  RANGE = 'RANGE', // 周期范围
  INTERVAL = 'INTERVAL', // 间隔执行
  SPECIFIC = 'SPECIFIC', // 指定值
}

/**
 * 违规规则状态枚举。
 */
export enum VIOLATION_RULE_STATUS_ENUMS {
  ENABLED = 'ENABLED', // 启用
  DISABLED = 'DISABLED', // 停用
}

/**
 * 违规规则筛选状态枚举。
 */
export enum VIOLATION_RULE_FILTER_STATUS_ENUMS {
  ALL = 'ALL', // 全部
  ENABLED = 'ENABLED', // 启用
  DISABLED = 'DISABLED', // 停用
}

/**
 * 问数日志结果状态枚举。
 */
export enum QUERY_LOG_RESULT_STATUS_ENUMS {
  INTERCEPT = 'INTERCEPT', // 拦截
  SUCCESS = 'SUCCESS', // 成功
}

/**
 * 问数日志风险预警枚举。
 */
export enum QUERY_LOG_RISK_WARNING_ENUMS {
  UNAUTHORIZED_DATA = 'UNAUTHORIZED_DATA', // 无权限数据源/表/字段
}

/**
 * 问数日志风险预警筛选枚举。
 */
export enum QUERY_LOG_FILTER_RISK_WARNING_ENUMS {
  ALL = 'ALL', // 全部
  UNAUTHORIZED_DATA = 'UNAUTHORIZED_DATA', // 无权限数据源/表/字段
}

/**
 * 预警记录结果状态枚举。
 */
export enum WARNING_RECORD_RESULT_STATUS_ENUMS {
  INTERCEPT = 'INTERCEPT', // 拦截
}

/**
 * 预警记录风险预警枚举。
 */
export enum WARNING_RECORD_RISK_WARNING_ENUMS {
  UNAUTHORIZED_DATA = 'UNAUTHORIZED_DATA', // 无权限数据源/表/字段
  SENSITIVITY_ROLE_MISMATCH = 'SENSITIVITY_ROLE_MISMATCH', // 敏感级别与角色不匹配
}

/**
 * 预警记录风险预警筛选枚举。
 */
export enum WARNING_RECORD_FILTER_RISK_WARNING_ENUMS {
  ALL = 'ALL', // 全部
  UNAUTHORIZED_DATA = 'UNAUTHORIZED_DATA', // 无权限数据源/表/字段
  SENSITIVITY_ROLE_MISMATCH = 'SENSITIVITY_ROLE_MISMATCH', // 敏感级别与角色不匹配
}

/**
 * 预警记录操作人员头像样式枚举。
 */
export enum WARNING_RECORD_OPERATOR_AVATAR_STYLE_ENUMS {
  ROUND = 'ROUND', // 圆形头像
  INLINE = 'INLINE', // 行内图标
}

export const MATH_LOG_TAB_ITEMS = [
  { value: MATH_LOG_TABS_ENUMS.VIOLATION_RULE, label: '违规规则' },
  { value: MATH_LOG_TABS_ENUMS.QUERY_LOG, label: '问数日志' },
  { value: MATH_LOG_TABS_ENUMS.WARNING_RECORD, label: '预警记录' },
  { value: MATH_LOG_TABS_ENUMS.BLACKLIST, label: '黑名单' },
] as const

export const VIOLATION_RULE_FILTER_STATUS_OPTIONS = [
  { value: VIOLATION_RULE_FILTER_STATUS_ENUMS.ALL, label: '状态' },
  { value: VIOLATION_RULE_FILTER_STATUS_ENUMS.ENABLED, label: '启用' },
  { value: VIOLATION_RULE_FILTER_STATUS_ENUMS.DISABLED, label: '停用' },
] as const

export const QUERY_LOG_FILTER_RISK_WARNING_OPTIONS = [
  { value: QUERY_LOG_FILTER_RISK_WARNING_ENUMS.ALL, label: '风险预警' },
  { value: QUERY_LOG_FILTER_RISK_WARNING_ENUMS.UNAUTHORIZED_DATA, label: '无权限数据源/表/字段' },
] as const

export const WARNING_RECORD_FILTER_RISK_WARNING_OPTIONS = [
  { value: WARNING_RECORD_FILTER_RISK_WARNING_ENUMS.ALL, label: '风险预警' },
  { value: WARNING_RECORD_FILTER_RISK_WARNING_ENUMS.UNAUTHORIZED_DATA, label: '无权限数据源/表/字段' },
  {
    value: WARNING_RECORD_FILTER_RISK_WARNING_ENUMS.SENSITIVITY_ROLE_MISMATCH,
    label: '敏感级别与角色不匹配',
  },
] as const

export const MATH_LOG_DETAIL_SUBSCRIPTION_RANGE_TAB_ITEMS = [
  { value: MATH_LOG_DETAIL_SUBSCRIPTION_RANGE_TAB_ENUMS.USER, label: '用户' },
  { value: MATH_LOG_DETAIL_SUBSCRIPTION_RANGE_TAB_ENUMS.ORG, label: '组织' },
  { value: MATH_LOG_DETAIL_SUBSCRIPTION_RANGE_TAB_ENUMS.USER_TAG, label: '人员标签' },
] as const

export const MATH_LOG_DETAIL_CRON_DIALOG_TAB_ITEMS = [
  { value: MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.SECOND, label: '秒' },
  { value: MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.MINUTE, label: '分钟' },
  { value: MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.HOUR, label: '小时' },
  { value: MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.DAY, label: '日' },
  { value: MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.MONTH, label: '月' },
  { value: MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.WEEK, label: '周' },
  { value: MATH_LOG_DETAIL_CRON_DIALOG_TAB_ENUMS.YEAR, label: '年' },
] as const
