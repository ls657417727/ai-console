import { useRef, useEffect, useState, useMemo, useCallback } from 'react'
import type { RequestResult } from '@/servers/request/request'
import type { TableColumn } from '@/components/table/type'
import { useDebounce } from '.'

type PageInfo = {
  /** 总数 */
  total?: number
  /** 返回结果数量 */
  size?: number
}
/**响应的数据类型 */
type ResData<T> = {
  code?: string
  message?: string
  data?: {
    page?: PageInfo
    /** 查询结果 */
    content?: T[]
    empty?: boolean
  }
}
// 定义一个工具类型，用于提取 T
type InferDataType<F> = F extends (
  ...args: any[]
) => Promise<RequestResult<ResData<infer T>>>
  ? T
  : never
// type ApiFn<T> = (...rest: any) => Promise<RequestResult<ResData<T>>>
type ApiFn = (...args: any[]) => Promise<RequestResult<ResData<any>>>
// 表格通用逻辑（分页展示、表格数据、关键词检索）
interface Params<F extends ApiFn> {
  /**是否初始化，默认false初始化  true禁用初始化 */
  unInitData?: boolean
  /**cancelLoadingWhenReload 默认false */
  cancelLoadingWhenReload?: boolean
  /**当前分页 */
  currentPage?: number
  /**分页大小默认20 */
  pageSize?: number
  /**表格列 */
  columns?: TableColumn<InferDataType<F>>[]
  apiFn: F
  apiParams?: Parameters<F>[0] & {
    size?: number
    current?: number
  }
}

function normalizeSearchParams(params: Record<string, any>) {
  return Object.entries(params).reduce(
    (acc, [key, value]) => {
      acc[key] = value === '' ? undefined : value
      return acc
    },
    {} as Record<string, any>
  )
}
/**useTable 类型根据apiFn推断 */
export function useTable<F extends ApiFn>(param: Params<F>) {
  const { apiFn: apiFun, apiParams } = param
  const [searchParams, setSearchParams] = useState(apiParams)
  const unInitDataRef = useRef(!!param.unInitData)
  const cancelLoadingWhenReload = param.cancelLoadingWhenReload || false
  const apiFunRef = useRef(apiFun)
  useEffect(() => {
    apiFunRef.current = apiFun
  }, [apiFun])
  const columns = useMemo(() => {
    return param.columns || []
  }, [param.columns]) //监听国际化切换
  const [page, setPage] = useState({
    current: param.currentPage || apiParams?.current || 1,
    size: param.pageSize || apiParams?.size || 10,
    ...apiParams,
  })

  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<InferDataType<F>[]>([])
  const [loaded, setLoaded] = useState(false)
  const pagination = useMemo(() => {
    return {
      current: page.current,
      pageSize: page.size,
      total: total,
      onChange: (page: number, size: number) => {
        setPage((prev) => {
          return {
            ...prev,
            current: page,
            size: size,
          }
        })
      },
    }
  }, [page, total])

  const loadData = useCallback(async () => {
    !cancelLoadingWhenReload && setLoading(true)
    setLoaded(true)
    try {
      // 处理传参
      const { error, data } = await apiFunRef.current({
        ...page,
      })
      if (!error) {
        setData(data?.content || [])
        setTotal(data?.page?.total || 0)
      }
    } finally {
      setLoading(false)
    }
  }, [cancelLoadingWhenReload, page])

  // 记录旧值

  useEffect(() => {
    if (unInitDataRef.current) return
    loadData()
  }, [loadData])

  const search = useCallback((form: Parameters<F>[0] = {}) => {
    unInitDataRef.current = false
    setSearchParams((prev) => {
      const mergedParams = {
        ...(prev || {}),
        ...form,
      } as Record<string, any>
      const nextParams = normalizeSearchParams(mergedParams)

      setPage((prevPage) => ({
        ...prevPage,
        ...nextParams,
        current: 1,
      }))
      return nextParams
    })
  }, [])

  // 不传form 重置所有参数，否则将部分参数重置为form
  const reset = useCallback(
    (form: Parameters<F>[0] = {}) => {
      if (Object.keys(form).length) {
        search(form)
      } else {
        setSearchParams(() => {
          const nextParams = { ...apiParams } as Record<string, any>
          setPage((prevPage) => ({
            ...prevPage,
            ...nextParams,
            current: 1,
          }))
          return nextParams
        })
      }
    },
    [apiParams, search]
  )

  return {
    columns,
    pagination,
    page: page.current,
    pageSize: page.size,
    total,
    loaded,
    loading,
    data,
    searchParams,
    setSearchParams,
    setData,
    setPage: (p: number, size: number) =>
      setPage({ ...page, current: p, size: size }),
    setLoading,
    reload: loadData,
    // 检索
    search,
    reset,
  }
}
