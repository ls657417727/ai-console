import dayjs from 'dayjs'
import { formatNumber } from '@/lib/utils'
import type {
  AgentItem,
  AgentCollectItem,
  ChatCollectItem,
  DailyStats,
} from '@/servers'
import type {
  TrendPoint,
  UserCenterFavoriteAgentItem,
  UserCenterFavoriteChatGroup,
  UserCenterFavoriteChatItem,
} from './type'

/**
 * 将接口返回的趋势数据转换为图表可用结构，并按日期升序排序。
 * @param stats 接口返回的每日统计数据。
 * @returns 图表使用的趋势点列表。
 */
export const mapDailyStatsToTrendPoints = (stats?: DailyStats[]): TrendPoint[] => {
  if (!Array.isArray(stats) || stats.length === 0) return []

  return [...stats]
    .sort((left, right) => dayjs(left.date).valueOf() - dayjs(right.date).valueOf())
    .map((item) => {
      const parsedDate = dayjs(item.date)
      return {
        date: parsedDate.isValid() ? parsedDate.format('YYYY-MM-DD') : item.date,
        label: parsedDate.isValid() ? parsedDate.format('MM-DD') : item.date,
        value: Number(item.value) || 0,
      }
    })
}

/**
 * Formats join date text for user profile display.
 * @param joinDate Original join date value from API.
 * @param fallback Fallback text when date is invalid.
 * @returns Formatted date text.
 * @throws No explicit exception is thrown by this function.
 */
export const formatJoinDate = (joinDate: string | undefined, fallback: string) => {
  if (!joinDate) return fallback
  const parsedDate = dayjs(joinDate)
  return parsedDate.isValid() ? parsedDate.format('YYYY-MM-DD') : fallback
}

/**
 * 格式化用户中心指标值，统一走全局 formatNumber 方法。
 * @param value 指标数值。
 * @returns 格式化后的指标文本。
 */
export const formatMetricValue = (value?: number | null): string => {
  if (value === null || value === undefined) return '--'
  const numericValue = Number(value)
  if (!Number.isFinite(numericValue)) return '--'

  return formatNumber(numericValue, {
    maximumFractionDigits: Number.isInteger(numericValue) ? 0 : 1,
  })
}

/**
 * 格式化图表 tooltip 数值，提供更细粒度的小数展示。
 * @param value 指标数值。
 * @returns 格式化后的 tooltip 数值文本。
 */
export const formatTrendTooltipValue = (value?: number | null): string => {
  if (value === null || value === undefined) return '--'
  return formatNumber(value, { maximumFractionDigits: 2 })
}

/**
 * Normalizes collected agent list from API payload.
 * @param items Raw collected agent records.
 * @returns Normalized collected agent list.
 * @throws No explicit exception is thrown by this function.
 */
export const normalizeFavoriteAgentItems = (
  items?: AgentCollectItem[]
): UserCenterFavoriteAgentItem[] => {
  if (!Array.isArray(items) || items.length === 0) return []

  return items.map((item) => ({
    id: Number(item.id) || 0,
    name: item.name || '--',
    logo: item.logo || '',
    description: item.description || '',
    flowType: Number(item.flowType) || 0,
    collectTime: item.collectTime || '',
    visitCount: Number(item.visitCount) || 0,
    creator: item.creator || '--',
  }))
}

/**
 * 归一化常用/使用记录智能体列表，兼容不同字段命名的时间信息。
 * @param items 常用或使用记录接口返回的智能体列表。
 * @returns 归一化后的智能体列表。
 */
export const normalizeUsageAgentItems = (
  items?: AgentItem[]
): UserCenterFavoriteAgentItem[] => {
  if (!Array.isArray(items) || items.length === 0) return []

  return items.map((item) => {
    const record = item as AgentItem & {
      useTime?: string
      usageTime?: string
      usedTime?: string
      updateTime?: string
      createTime?: string
    }
    const usageTime =
      record.useTime ||
      record.usageTime ||
      record.usedTime ||
      record.updateTime ||
      record.createTime ||
      ''

    return {
      id: Number(record.id) || 0,
      name: record.name || '--',
      logo: record.logo || '',
      description: record.description || '',
      flowType: Number(record.flowType) || 0,
      collectTime: usageTime,
      visitCount: Number(record.visitCount) || 0,
      creator: record.creator || '--',
    }
  })
}

/**
 * Normalizes collected chat list from API payload.
 * @param items Raw collected chat records.
 * @returns Normalized collected chat list.
 * @throws No explicit exception is thrown by this function.
 */
export const normalizeFavoriteChatItems = (
  items?: ChatCollectItem[]
): UserCenterFavoriteChatItem[] => {
  if (!Array.isArray(items) || items.length === 0) return []

  return items.map((item) => ({
    id: Number(item.id) || 0,
    chatId: item.chatId || '',
    content: item.content || '--',
    collectTime: item.collectTime || '',
  }))
}

/**
 * Filters collected agents by keyword.
 * @param items Collected agent list.
 * @param keyword Search keyword.
 * @returns Filtered collected agent list.
 * @throws No explicit exception is thrown by this function.
 */
export const filterFavoriteAgentItemsByKeyword = (
  items: UserCenterFavoriteAgentItem[],
  keyword: string
): UserCenterFavoriteAgentItem[] => {
  const nextKeyword = keyword.trim().toLowerCase()
  if (!nextKeyword) return items

  return items.filter((item) => {
    const searchable = `${item.name} ${item.description} ${item.creator}`.toLowerCase()
    return searchable.includes(nextKeyword)
  })
}

/**
 * Filters collected chats by keyword.
 * @param items Collected chat list.
 * @param keyword Search keyword.
 * @returns Filtered collected chat list.
 * @throws No explicit exception is thrown by this function.
 */
export const filterFavoriteChatItemsByKeyword = (
  items: UserCenterFavoriteChatItem[],
  keyword: string
): UserCenterFavoriteChatItem[] => {
  const nextKeyword = keyword.trim().toLowerCase()
  if (!nextKeyword) return items

  return items.filter((item) => item.content.toLowerCase().includes(nextKeyword))
}

/**
 * Parses time text to timestamp for sorting.
 * @param value Time text.
 * @returns Unix timestamp in milliseconds.
 * @throws No explicit exception is thrown by this function.
 */
function parseTimestamp(value: string): number {
  const parsedValue = dayjs(value).valueOf()
  return Number.isFinite(parsedValue) ? parsedValue : 0
}

/**
 * Groups collected chats by date for timeline rendering.
 * @param items Collected chat list.
 * @returns Grouped chat timeline records.
 * @throws No explicit exception is thrown by this function.
 */
export const groupFavoriteChatItemsByDate = (
  items: UserCenterFavoriteChatItem[]
): UserCenterFavoriteChatGroup[] => {
  if (items.length === 0) return []

  const sortedItems = [...items].sort(
    (left, right) => parseTimestamp(right.collectTime) - parseTimestamp(left.collectTime)
  )

  const groupedMap = new Map<string, UserCenterFavoriteChatItem[]>()

  sortedItems.forEach((item) => {
    const parsedDate = dayjs(item.collectTime)
    const dateKey = parsedDate.isValid() ? parsedDate.format('YYYY/MM/DD') : '--/--/--'
    const bucket = groupedMap.get(dateKey) || []
    bucket.push(item)
    groupedMap.set(dateKey, bucket)
  })

  return Array.from(groupedMap.entries()).map(([dateKey, list]) => {
    const [year, month, day] = dateKey.split('/')
    return {
      dateKey,
      year: year || '--',
      month: month || '--',
      day: day || '--',
      items: list,
    }
  })
}

