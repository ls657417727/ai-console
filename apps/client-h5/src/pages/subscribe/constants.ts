export type SubscriptionDiscoverItem = {
  id: string
  title: string
  description: string
  subscribedCount: number
  highlighted?: boolean
}

export type SubscriptionActiveItem = {
  id: string
  title: string
  description: string
  subscribedAt: string
  lastExecutedAt: string
  refreshCycle: string
}

export const SUBSCRIBE_DISCOVER_LIST: SubscriptionDiscoverItem[] = [
  {
    id: 'user-activity-weekly',
    title: '用户活跃度周报',
    description:
      '聚焦最近一周活跃人数、访问频次和高活跃应用，帮助快速把握用户使用趋势。',
    subscribedCount: 42,
  },
  {
    id: 'sales-daily-analysis',
    title: '销售日报分析',
    description:
      '整合全品类销售额、增长率和区域变化，适合每天快速查看业务波动。',
    subscribedCount: 42,
    highlighted: true,
  },
  {
    id: 'marketing-roi',
    title: '营销 ROI 追踪',
    description:
      '聚合渠道投放、转化表现和线索成本，持续跟踪不同营销动作的投入产出。',
    subscribedCount: 42,
  },
  {
    id: 'regional-sales',
    title: '区域销售分析',
    description:
      '对比各区域销售趋势、重点城市表现和异常波动，方便定位增长机会。',
    subscribedCount: 42,
  },
  {
    id: 'staff-performance',
    title: '员工绩效评估',
    description:
      '围绕目标完成率、协同效率和项目参与度，形成稳定的绩效观察视角。',
    subscribedCount: 42,
  },
  {
    id: 'customer-retention',
    title: '客户留存洞察',
    description:
      '分析新老客户回访、复购节奏与流失风险，帮助优化客户运营动作。',
    subscribedCount: 42,
  },
]

export const SUBSCRIBE_ACTIVE_LIST: SubscriptionActiveItem[] = [
  {
    id: 'user-activity-weekly',
    title: '用户活跃度周报',
    description:
      '聚焦最近一周活跃人数、访问频次和高活跃应用，帮助快速把握用户使用趋势。',
    subscribedAt: '2026-05-08',
    lastExecutedAt: '2026-05-08',
    refreshCycle: '每周更新',
  },
  {
    id: 'sales-daily-analysis',
    title: '销售日报分析',
    description:
      '整合全品类销售额、增长率和区域变化，适合每天快速查看业务波动。',
    subscribedAt: '2026-05-08',
    lastExecutedAt: '2026-05-08',
    refreshCycle: '每日更新',
  },
  {
    id: 'marketing-roi',
    title: '营销 ROI 追踪',
    description:
      '聚合渠道投放、转化表现和线索成本，持续跟踪不同营销动作的投入产出。',
    subscribedAt: '2026-05-08',
    lastExecutedAt: '2026-05-08',
    refreshCycle: '每周更新',
  },
  {
    id: 'staff-performance',
    title: '员工绩效评估',
    description:
      '围绕目标完成率、协同效率和项目参与度，形成稳定的绩效观察视角。',
    subscribedAt: '2026-05-08',
    lastExecutedAt: '2026-05-08',
    refreshCycle: '每周更新',
  },
  {
    id: 'regional-sales',
    title: '区域销售分析',
    description:
      '对比各区域销售趋势、重点城市表现和异常波动，方便定位增长机会。',
    subscribedAt: '2026-05-08',
    lastExecutedAt: '2026-05-08',
    refreshCycle: '每周更新',
  },
]
