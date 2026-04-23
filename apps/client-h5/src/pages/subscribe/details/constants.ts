import { SUBSCRIBE_ACTIVE_LIST, SUBSCRIBE_DISCOVER_LIST } from '../constants'

export type SubscribeDetailData = {
  title: string
  tagText: string
  description: string
  isSubscribed?: boolean
  subscribedAt: string
  lastExecutedAt: string
  refreshCycle: string
  resultTitle: string
  resultTime: string
}

export const SUBSCRIBE_DETAIL: SubscribeDetailData = {
  title: '用户活跃度周报',
  tagText: '已订阅 42',
  description:
    '聚合最近一周用户访问、应用使用和活跃波动，帮助快速识别高活跃人群与重点应用。',
  isSubscribed: true,
  subscribedAt: '2026-05-08',
  lastExecutedAt: '2026-05-08',
  refreshCycle: '每周更新',
  resultTitle: '用户活跃度分析',
  resultTime: '2026-05-08 12:00',
}

export const resolveSubscribeDetail = (
  id?: string
): SubscribeDetailData => {
  if (!id) {
    return SUBSCRIBE_DETAIL
  }

  const activeItem = SUBSCRIBE_ACTIVE_LIST.find((item) => item.id === id)
  const discoverItem = SUBSCRIBE_DISCOVER_LIST.find((item) => item.id === id)

  if (!activeItem && !discoverItem) {
    return SUBSCRIBE_DETAIL
  }

  const title = activeItem?.title || discoverItem?.title || SUBSCRIBE_DETAIL.title
  const description =
    activeItem?.description ||
    discoverItem?.description ||
    SUBSCRIBE_DETAIL.description
  const subscribedCount =
    discoverItem?.subscribedCount ||
    Number(SUBSCRIBE_DETAIL.tagText.replace(/[^\d]/g, '')) ||
    42

  return {
    ...SUBSCRIBE_DETAIL,
    description,
    isSubscribed: Boolean(activeItem),
    lastExecutedAt: activeItem?.lastExecutedAt || SUBSCRIBE_DETAIL.lastExecutedAt,
    refreshCycle: activeItem?.refreshCycle || SUBSCRIBE_DETAIL.refreshCycle,
    resultTitle: `${title}分析`,
    subscribedAt: activeItem?.subscribedAt || SUBSCRIBE_DETAIL.subscribedAt,
    tagText: `已订阅 ${subscribedCount}`,
    title,
  }
}

export const TOP_USER_USAGE = {
  title: 'Top 10 用户最近使用应用次数',
  description: '帮助识别高频用户，观察最近一段时间内最活跃的使用群体。',
  legend: '应用点击量',
  max: 50,
  value: 50,
  label: '管理员',
} as const

export const TOP_POPULAR_APPS = {
  title: '最近一周最受欢迎的应用',
  description: '对比各个应用的近一周使用次数，快速判断用户更关注哪些工具。',
  legend: '用户使用次数',
  max: 50,
  items: [
    { label: '仪表盘对话', value: 46 },
    { label: '情感分析模型精简', value: 32 },
    { label: '企业知识问答', value: 28 },
    { label: '项目日报助手', value: 24 },
    { label: '用户画像查询', value: 20 },
    { label: '区域销售洞察', value: 16 },
    { label: '财务周报生成', value: 12 },
    { label: '供应链预警分析', value: 12 },
  ],
} as const

export const ACTIVITY_TREND = {
  title: '最近 30 天用户活跃趋势',
  description: '按天观察活跃人数的变化情况，识别高峰、低谷与异常波动。',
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
} as const
