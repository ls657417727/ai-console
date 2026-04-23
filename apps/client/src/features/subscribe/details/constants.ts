import type { PortalScheduledTaskCenterDetailResponse } from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'

export type SubscribeDetailData = PortalScheduledTaskCenterDetailResponse

export const TOP_USER_USAGE = {
  title: 'Top 10 用户最近使用应用次数',
  description: '分析每个用户最近使用应用的次数，用于了解用户活跃度。',
  legend: '应用点击量',
  max: 50,
  value: 50,
  label: '管理员',
}

export const TOP_POPULAR_APPS = {
  title: '最近一周内最受欢迎的 Top 10 应用',
  description: '分析最近一周内每个应用的使用次数，用于了解应用受欢迎程度。',
  legend: '用户使用次数',
  max: 50,
  items: [
    { label: '仪表盘对话', value: 46 },
    { label: '情感分析模型精简', value: 32 },
    { label: '应用 A', value: 28 },
    { label: '应用 B', value: 24 },
    { label: '应用 C', value: 20 },
    { label: '应用 D', value: 16 },
    { label: '应用 E', value: 12 },
    { label: '应用 F', value: 12 },
  ],
}

export const ACTIVITY_TREND = {
  title: '最近 30 天用户活跃趋势',
  description: '分析每个用户最近使用应用的次数，用于了解用户活跃度。',
  legend: '用户活跃量',
  dates: [
    '2026-05-01',
    '2026-05-02',
    '2026-05-03',
    '2026-05-04',
    '2026-05-05',
    '2026-05-06',
    '2026-05-07',
  ],
  values: [26, 27, 32, 29, 48, 27, 26],
  tooltipDate: '2026-05-07',
  tooltipValue: 512,
}
