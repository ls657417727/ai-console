import {
  mobileApiPortalScheduledTaskCenterDetailGet,
  mobileApiPortalScheduledTaskCenterListGet,
  mobileApiPortalScheduledTaskCenterSubscribePost,
  mobileApiPortalScheduledTaskCenterUnsubscribePost,
  type PortalScheduledTaskCenterDetailResponse,
  type PortalScheduledTaskCenterListItem,
} from '@/servers'
import type {
  SubscriptionActiveItem,
  SubscriptionDiscoverItem,
} from './constants'
import type { SubscribeDetailData } from './details/constants'

const formatDateTime = (value?: string) => value || '-'

const getTaskTitle = (
  item: Pick<PortalScheduledTaskCenterListItem, 'displayTitle' | 'taskName'>
) => item.displayTitle || item.taskName || '-'

const toDiscoverItem = (
  item: PortalScheduledTaskCenterListItem
): SubscriptionDiscoverItem => ({
  id: String(item.id),
  title: getTaskTitle(item),
  description: item.description || '',
  subscribedCount: item.subscriptionCount || 0,
  highlighted: item.isSubscribed,
})

const toActiveItem = (
  item: PortalScheduledTaskCenterListItem
): SubscriptionActiveItem => ({
  id: String(item.id),
  title: getTaskTitle(item),
  description: item.description || '',
  subscribedAt: formatDateTime(item.subscriptionTime),
  lastExecutedAt: formatDateTime(item.lastExecuteTime),
  refreshCycle: item.updateFrequency || '-',
})

export const fetchSubscribeList = async ({
  spaceId,
  tab,
  keyword,
}: {
  spaceId: number
  tab: 'discover' | 'subscribed'
  keyword: string
}) => {
  const { error, data } = await mobileApiPortalScheduledTaskCenterListGet(
    {
      space_id: spaceId,
      current: 1,
      size: 100,
      keyword: keyword.trim() || undefined,
      tab,
    },
    { hideToast: true }
  )

  if (error) return []

  const list = data?.content || []
  return tab === 'discover' ? list.map(toDiscoverItem) : list.map(toActiveItem)
}

export const toSubscribeDetail = (
  detail: PortalScheduledTaskCenterDetailResponse
): SubscribeDetailData => {
  const title = detail.displayTitle || detail.taskName || '-'
  const resultTime =
    detail.latestExecution?.finishedAt ||
    detail.latestExecution?.startedAt ||
    detail.lastExecuteTime

  return {
    title,
    tagText: `已订阅${detail.subscriptionCount || 0}`,
    description: detail.description || '',
    isSubscribed: detail.isSubscribed,
    subscribedAt: formatDateTime(detail.subscriptionTime),
    lastExecutedAt: formatDateTime(detail.lastExecuteTime),
    refreshCycle: detail.updateFrequency || '-',
    resultTitle: `${title}分析`,
    resultTime: formatDateTime(resultTime),
  }
}

export const fetchSubscribeDetail = async ({
  spaceId,
  id,
}: {
  spaceId: number
  id: string
}) => {
  const taskId = Number(id)
  if (!Number.isFinite(taskId)) return null

  const { error, data } = await mobileApiPortalScheduledTaskCenterDetailGet(
    {
      space_id: spaceId,
      task_id: taskId,
    },
    { hideToast: true }
  )

  if (error || !data) return null
  return toSubscribeDetail(data)
}

export const subscribeScheduledTask = async ({
  spaceId,
  id,
}: {
  spaceId: number
  id: string
}) => {
  const taskId = Number(id)
  if (!Number.isFinite(taskId)) return false

  const { error } = await mobileApiPortalScheduledTaskCenterSubscribePost({
    spaceId,
    taskId,
  })

  return !error
}

export const unsubscribeScheduledTask = async ({
  spaceId,
  id,
}: {
  spaceId: number
  id: string
}) => {
  const taskId = Number(id)
  if (!Number.isFinite(taskId)) return false

  const { error } = await mobileApiPortalScheduledTaskCenterUnsubscribePost({
    spaceId,
    taskId,
  })

  return !error
}
