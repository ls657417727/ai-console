import type { TFunction } from 'i18next'
import type { SysMenuTreeVO } from '@/servers'
import { fileContentGet } from '@/servers/api/atai-agent/system/file/file'
import { axiosInstance as axios } from '@/servers/request/request'
import { type ClassValue, clsx } from 'clsx'
import dayjs from 'dayjs'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function sleep(ms: number = 1000) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Generates page numbers for pagination with ellipsis
 * @param currentPage - Current page number (1-based)
 * @param totalPages - Total number of pages
 * @returns Array of page numbers and ellipsis strings
 *
 * Examples:
 * - Small dataset (≤5 pages): [1, 2, 3, 4, 5]
 * - Near beginning: [1, 2, 3, 4, '...', 10]
 * - In middle: [1, '...', 4, 5, 6, '...', 10]
 * - Near end: [1, '...', 7, 8, 9, 10]
 */
export function getPageNumbers(currentPage: number, totalPages: number) {
  const maxVisiblePages = 5 // Maximum number of page buttons to show
  const rangeWithDots = []

  if (totalPages <= maxVisiblePages) {
    // If total pages is 5 or less, show all pages
    for (let i = 1; i <= totalPages; i++) {
      rangeWithDots.push(i)
    }
  } else {
    // Always show first page
    rangeWithDots.push(1)

    if (currentPage <= 3) {
      // Near the beginning: [1] [2] [3] [4] ... [10]
      for (let i = 2; i <= 4; i++) {
        rangeWithDots.push(i)
      }
      rangeWithDots.push('...', totalPages)
    } else if (currentPage >= totalPages - 2) {
      // Near the end: [1] ... [7] [8] [9] [10]
      rangeWithDots.push('...')
      for (let i = totalPages - 3; i <= totalPages; i++) {
        rangeWithDots.push(i)
      }
    } else {
      // In the middle: [1] ... [4] [5] [6] ... [10]
      rangeWithDots.push('...')
      for (let i = currentPage - 1; i <= currentPage + 1; i++) {
        rangeWithDots.push(i)
      }
      rangeWithDots.push('...', totalPages)
    }
  }

  return rangeWithDots
}

/**
 * 将一维数组转换为树形结构
 * @param items 一维数组
 * @param options 配置选项
 * @param options.idKey 节点ID的字段名，默认 'id'
 * @param options.parentIdKey 父节点ID的字段名，默认 'parentId'
 * @param options.childrenKey 子节点数组的字段名，默认 'children'
 * @param options.rootParentValue 根节点的父ID值，默认 null
 * @returns 树形结构数组
 */
type TreeStructureResult<T> = {
  rootNodes: Array<T & { [key: string]: any }>
  itemMap: Map<any, T & { [key: string]: any }>
}
export function arrayToTree<T extends Record<string, any>>(
  items: T[],
  options: {
    idKey?: keyof T
    parentIdKey?: keyof T
    childrenKey?: string
    rootParentValue?: any
    filter?: (item: T) => boolean
  } = {}
): TreeStructureResult<T> {
  // 设置默认配置
  const {
    idKey = 'id',
    parentIdKey = 'parentId',
    childrenKey = 'children',
    rootParentValue = null,
    filter,
  } = options

  // 先过滤数据（如果有过滤函数）
  const filteredItems = filter ? items.filter(filter) : [...items]

  // 创建节点映射表，方便快速查找
  const itemMap = new Map<any, T & { [key: string]: any }>()

  // 初始化所有节点，添加children属性
  const treeNodes = filteredItems.map((item) => {
    const node = { ...item }
    const existingChildren = Array.isArray(node[childrenKey])
      ? node[childrenKey]
      : []
    // @ts-ignore
    node[childrenKey] = [...existingChildren]
    itemMap.set(node[idKey], node)
    return node
  })

  // 构建树形结构
  const rootNodes: Array<T & { [key: string]: any }> = []

  const isRootNode = (parentId: any) => {
    if (parentId === rootParentValue) return true
    if (parentId == null && rootParentValue == null) return true
    if (
      parentId != null &&
      rootParentValue != null &&
      `${parentId}` === `${rootParentValue}`
    )
      return true
    // 当找不到父级且 parentId 为空时，也视为根节点，避免数据丢失
    if (parentId === undefined || parentId === null || parentId === '')
      return true
    return false
  }

  for (const node of treeNodes) {
    const parentId = node[parentIdKey]
    const parentNode = isRootNode(parentId) ? undefined : itemMap.get(parentId)

    if (parentNode) {
      // 如果找到父节点，添加到父节点的children中
      parentNode[childrenKey].push(node)
      continue
    }

    // 如果是根节点、缺少父节点信息，或者父节点不存在，都放到根节点，避免节点丢失
    rootNodes.push(node)
  }

  return { rootNodes, itemMap }
}

/**判断值 是否不为空 null、undefined、''、[]、{} */
export function isNotEmpty(value: unknown): boolean {
  if (value instanceof Array) {
    return value.length !== 0
  }
  if (typeof value === 'object' && value !== null) {
    return Object.keys(value).length !== 0
  }
  return value !== null && value !== undefined && value !== ''
}

/**下载文件
 * @param url string 文件地址（全部地址）
 * @param label string 文件名
 */
export function downloadFile(url: string, label: string) {
  console.log('download file :>> ', url)

  return axios
    .get(url, { responseType: 'blob' })
    .then((res: any) => {
      const blob = new Blob([res.data])
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = label
      link.click()
      URL.revokeObjectURL(link.href)
    })
    .catch(console.error)
}
/**下载json
 * @param content json对象
 */
export function downloadJson(content: JSON) {
  const jsonStr = JSON.stringify(content)
  const jsonString = `data:text/json;chatset=utf-8,${encodeURIComponent(jsonStr)}`

  const link = document.createElement('a')
  link.href = jsonString
  link.download = `sample.json`

  link.click()
}

// 校验合法json
export function isValidJSON(str: string) {
  if (typeof str !== 'string') return false

  // 简单的前置检查
  str = str.trim()
  if (
    !(str.startsWith('{') && str.endsWith('}')) &&
    !(str.startsWith('[') && str.endsWith(']'))
  ) {
    return false
  }

  // 完整解析验证
  try {
    JSON.parse(str)
    return true
  } catch (e) {
    return false
  }
}

// 取后缀名
export function getFileExtension(filename: string) {
  const basename: string = filename.split(/[\\/]/).pop() || '' // 去除路径
  const match = basename.match(/\.([^.]+)$/)
  return (match ? match[1] : '').toUpperCase()
}

/**
 * 截取字符串并在末尾添加省略号（如果需要）
 * @param {string} str - 要处理的字符串
 * @param {number} maxLength - 最大允许长度
 * @returns {string} 处理后的字符串
 */
export function truncateString(str: string, maxLength: number) {
  // 检查输入是否有效
  if (
    typeof str !== 'string' ||
    typeof maxLength !== 'number' ||
    maxLength < 0
  ) {
    return str
  }

  // 如果字符串长度不超过最大长度，直接返回原字符串
  if (str.length <= maxLength) {
    return str
  }

  // 截取字符串并添加省略号
  return str.substring(0, maxLength) + '...'
}

/**
 * 根据图片id获取文件内容并返回可用的本地URL
 * @param id 图片id
 * @returns Blob URL，失败时返回空字符串
 */
const imgCache = new Map()
export async function getImageUrlById(id?: string | null) {
  if (!id) return ''
  if (imgCache.get(id)) return imgCache.get(id)

  const { data, error } = await fileContentGet({ id }, { responseType: 'blob',hideToast:true })

  if (error || !data) {
    console.error('Failed to fetch image by id:', error)
    return ''
  }

  const blob = new Blob([data as BlobPart], { type: 'image/jpeg' })
  const imgUrl = URL.createObjectURL(blob)
  imgCache.set(id, imgUrl)
  return imgUrl
}

/**
 * 将 Date、时间戳或日期字符串格式化为目标格式
 * @param date - 日期对象、时间戳（number）或可解析的日期字符串
 * @param format - 目标格式，默认 'YYYY-MM-DD HH:mm:ss'
 * @returns 格式化后的字符串
 */
export function formatDate(
  date: Date | number | string,
  format: string = 'YYYY-MM-DD HH:mm:ss'
): string {
  // Day.js 能自动处理 Date、number（时间戳）、string
  const d = dayjs(date)

  // 可选：检查是否为无效日期
  if (!d.isValid()) {
    console.warn('Invalid date provided to formatDate:', date)
    return '' // 或抛出错误 throw new Error('Invalid date')
  }
  return d.format(format)
}

type FormatNumberOptions = {
  locale?: string
  minimumFractionDigits?: number
  maximumFractionDigits?: number
  useGrouping?: boolean
  notation?: 'standard' | 'scientific' | 'engineering' | 'compact'
  abbreviate?: boolean
  fallback?: string
}

/**
 * 格式化数字，默认开启千分位分隔
 * @param value 需要格式化的数字值，支持 number / string，空值返回 fallback
 * @param options 格式化配置项
 * @returns 格式化后的数字文本
 * @example formatNumber(1234567) => "1,234,567"
 * @example formatNumber(1234.567, { maximumFractionDigits: 2 }) => "1,234.57"
 * @example formatNumber(1200, { notation: 'compact' }) => "1.2K"
 */
export function formatNumber(
  value: number | string | null | undefined,
  options: FormatNumberOptions = {}
): string {
  const {
    locale = 'zh-CN',
    minimumFractionDigits = 0,
    maximumFractionDigits = 0,
    useGrouping = true,
    notation = 'standard',
    abbreviate = true,
    fallback = '--',
  } = options

  if (value === null || value === undefined || value === '') {
    return fallback
  }

  const numericValue = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(numericValue)) {
    return fallback
  }

  // 规范化小数位配置，避免 minimumFractionDigits > maximumFractionDigits 触发 RangeError
  const normalizedMinFractionDigits = Number.isInteger(minimumFractionDigits)
    ? Math.min(Math.max(minimumFractionDigits, 0), 20)
    : 0
  const normalizedMaxFractionDigits = Number.isInteger(maximumFractionDigits)
    ? Math.min(Math.max(maximumFractionDigits, normalizedMinFractionDigits), 20)
    : normalizedMinFractionDigits

  if (abbreviate) {
    const abs = Math.abs(numericValue)
    const units = [
      { value: 1e12, symbol: 'T' },
      { value: 1e9, symbol: 'B' },
      { value: 1e6, symbol: 'M' },
      { value: 1e3, symbol: 'K' },
    ]

    const matched = units.find((unit) => abs >= unit.value)
    if (matched) {
      const shortValue = numericValue / matched.value
      const formattedShort = new Intl.NumberFormat(locale, {
        minimumFractionDigits: normalizedMinFractionDigits,
        maximumFractionDigits: normalizedMaxFractionDigits,
        useGrouping: false,
      }).format(shortValue)
      return `${formattedShort}${matched.symbol}`
    }
  }

  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: normalizedMinFractionDigits,
    maximumFractionDigits: normalizedMaxFractionDigits,
    useGrouping,
    notation,
  }).format(numericValue)
}

export function getMenuMeta(item: SysMenuTreeVO) {
  try {
    const extObject = JSON.parse(item.ext || '{}') as {
      hideMenu?: boolean
      activeMenu?: string
      spaceType?: number
      fullScreen?: boolean
      i18n?: string
      localIconName?: string
    }
    return {
      hideMenu: extObject.hideMenu ?? false,
      activeMenu: extObject.activeMenu,
      spaceType: extObject.spaceType,
      fullScreen: extObject.fullScreen ?? false,
      i18n: extObject.i18n,
      localIconName: extObject.localIconName,
    }
  } catch (error) {
    console.error('菜单字段ext配置error', error)
    return {
      hideMenu: false,
      activeMenu: undefined,
      spaceType: undefined,
      fullScreen: false,
      i18n: undefined,
      localIconName: undefined,
    }
  }
}

export function getMenuLabel(item: SysMenuTreeVO, t: TFunction) {
  const { i18n } = getMenuMeta(item)
  if (!i18n) return item.name || ''
  // return t(`menu:${i18n}`, { defaultValue: item.name || i18n })
  return t(`menu.${i18n}`, { defaultValue: item.name || i18n })
}

// 降级方案：使用 execCommand
const fallbackCopyText = (text: string): boolean => {
  const textArea = document.createElement('textarea')
  textArea.value = text

  // 确保在移动端和各种浏览器上不抖动且不可见
  textArea.style.position = 'fixed'
  textArea.style.left = '-9999px'
  textArea.style.top = '0'
  textArea.style.opacity = '0'
  document.body.appendChild(textArea)

  textArea.focus()
  textArea.select()

  try {
    const successful = document.execCommand('copy')
    document.body.removeChild(textArea)
    return successful
  } catch (err) {
    console.error('Fallback copy failed:', err)
    document.body.removeChild(textArea)
    return false
  }
}

/**
 * 复制到剪切板
 * @param input 字符串或 DOM 元素
 * @returns Promise<boolean> 复制是否成功
 */
export const copyText = async (
  input: string | HTMLElement
): Promise<boolean> => {
  // 1. 统一提取文本内容
  const textToCopy = typeof input === 'string' ? input : input.innerText

  // 2. 优先尝试现代 Clipboard API (仅在 HTTPS 或 localhost 下可用)
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(textToCopy)
      return true
    } catch (err) {
      console.warn('Clipboard API failed, trying fallback...', err)
      // 如果 Clipboard API 失败，继续走下方的降级逻辑
    }
  }

  // 3. 降级逻辑：使用 textarea + execCommand
  // 即使是 HTMLElement，现代做法也是取其 text 后复制，而非操纵 Selection
  return fallbackCopyText(textToCopy)
}

export function formatStrTime(time: string, notSameDayFormat: string): string {
  if (!time) return ''
  const date1 = new Date(time)
  const date2 = new Date()
  return date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
    ? formatDate(date1, 'HH:mm')
    : formatDate(date1, notSameDayFormat)
}

export const checkSassUrl = (url: string) => {
  return url.replace(/https?:\/\/[^\/]+/, __APP_ENV__.BASE_URL)
}

export function classNames(...classes: Array<string>) {
  return classes.filter(Boolean).join(' ')
}
