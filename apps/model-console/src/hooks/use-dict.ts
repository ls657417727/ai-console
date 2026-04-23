import { useEffect, useMemo, useState } from 'react'
import {
  configGetValueByKeyGet,
  dictDataPageGet,
  type DictDataPageVO,
  type PageDataDictDataPageVO,
} from '@/servers'
import { useTranslation } from 'react-i18next'

// 定义 Hook 的返回类型
export type UseDictResult<T> = {
  /** 转换后的选项数组，已处理多语言 label */
  data: T[]
  /** 键值对映射表，Key 为字典的 value，Value 为整条记录 */
  dataMap: Record<string | number, T>
  /** 加载状态 */
  loading: boolean
  /** 手动刷新方法 */
  refresh: () => Promise<void>
}

export type SystemKey = {
  id: string
  name: string
  enable: number
  value: string
}

export type KeyData = {
  label: string
  value: string
}
const cacheDictData = new Map<string, PageDataDictDataPageVO>()
/**清除字典缓存 */
export const clearDictCache = () => cacheDictData.clear()
/** forceUpadte强制刷新*/
const fetchDataData = async (key: string, forceUpadte = false) => {
  if (cacheDictData.has(key) && !forceUpadte) {
    return cacheDictData.get(key)
  }
  const { data: responseData, error } = await dictDataPageGet({
    current: 1,
    size: 100,
    dictType: key,
  })
  if (responseData?.content && !error) {
    cacheDictData.set(key, responseData) //缓存数据
    return responseData
  }
  return {
    content: []
  }
}

/**
 * 获取字典数据 Hook
 * @template T 字典项类型，默认继承自 DictDataPageVO
 * @param key 字典类型编码
 */
export function useDict<T extends DictDataPageVO = DictDataPageVO>(
  key: string
): UseDictResult<T> {
  const { i18n } = useTranslation()

  const [rawList, setRawList] = useState<T[]>([])
  const [loading, setLoading] = useState(false)
  const getData = async (forceUpadte = false) => {
    setLoading(true)
    try {
      const responseData = await fetchDataData(key, forceUpadte)
      if (responseData?.content) {
        setRawList(responseData.content as unknown as T[])
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (key) getData()
  }, [key])

  // 明确 result 的返回类型
  const result = useMemo((): {
    data: T[]
    dataMap: Record<string | number, T>
  } => {
    if (!rawList || rawList.length === 0) {
      return { data: [], dataMap: {} }
    }

    const isEn = i18n.language?.startsWith('en')

    // 处理多语言并保持 T 的其他属性
    const localized: T[] = rawList.map((item) => ({
      ...item,
      label: isEn ? item.labelEn || item.label : item.label,
    }))

    // 类型化 reduce 累加器
    const map = localized.reduce<Record<string | number, T>>((acc, cur) => {
      if (cur.value !== undefined && cur.value !== null) {
        acc[cur.value] = cur
      }
      return acc
    }, {})

    return { data: localized, dataMap: map }
  }, [rawList, i18n.language])

  return {
    ...result,
    loading,
    refresh: getData,
  }
}

/**
 * 获取系统类型配置数据 Hook
 * @template T 系统配置项类型，默认继承自 SystemKey
 * @param key 配置项 key
 * @param showAll 是否添加“全部”选项
 */
export function useSystemKeyData<T extends SystemKey = SystemKey>(
  key: string,
  showAll = false
): UseDictResult<T & KeyData> {
  const { i18n, t } = useTranslation()

  const [rawList, setRawList] = useState<T[]>([])
  const [loading, setLoading] = useState(false)

  const getData = async () => {
    setLoading(true)
    try {
      const { data: responseData, error } = await configGetValueByKeyGet({
        key,
      })
      if (error || !responseData?.result) return

      try {
        const parsed = JSON.parse(responseData.result) as T[]
        setRawList(parsed)
      } catch {
        setRawList([])
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (key) getData()
  }, [key])

  const result = useMemo((): {
    data: Array<T & KeyData>
    dataMap: Record<string | number, T & KeyData>
  } => {
    if (!rawList || rawList.length === 0) {
      return { data: [], dataMap: {} }
    }

    const transformed = rawList.map((item) => ({
      ...item,
      label: item.name,
      value: item.value || item.id,
    }))

    const map = transformed.reduce<Record<string | number, T & KeyData>>(
      (acc, cur) => {
        if (cur.value !== undefined && cur.value !== null) {
          acc[cur.value] = cur
        }
        return acc
      },
      {}
    )

    const allItem = {
      label: t('common.selectAll'),
      value: '',
      id: '',
      name: '',
      enable: 1,
    } as T & KeyData

    return {
      data: showAll ? [allItem, ...transformed] : transformed,
      dataMap: map,
    }
  }, [rawList, showAll, i18n.language, t])

  return {
    ...result,
    loading,
    refresh: getData,
  }
}
