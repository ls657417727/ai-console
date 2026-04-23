import { useCallback, useEffect, useRef, useState } from 'react'
import type { AxiosRequestConfig } from 'axios'

type ExtractApiParams<T extends (...args: any[]) => any> = Parameters<T>[0]
type ExtractApiReturn<T extends (...args: any[]) => any> = Awaited<
  ReturnType<T>
>

export interface UseRequestOptions<
  TApi extends (...args: any) => Promise<any>,
> {
  /** 请求函数 */
  api: TApi
  /** 请求参数 */
  params?: ExtractApiParams<TApi>
  // 动态参数
  dynamicParams?: string | number
  /** 是否立即执行，默认 true */
  immediate?: boolean
  /** 成功回调 */
  onSuccess?: (data: ExtractApiReturn<TApi>) => void
  /** 失败回调 */
  onError?: (error: any) => void
  /** 完成回调 */
  onComplete?: () => void
  /** 锁 */
  clock?: boolean
  /** 是否取消上一次未完成的请求，默认 false */
  abortPrevious?: boolean
}

export interface UseRequestReturn<
  TApi extends (...args: any[]) => Promise<any>,
> {
  /** 响应数据 */
  data: ExtractApiReturn<TApi>['data'] | null
  /** 更新数据 */
  changeData: (newData: ExtractApiReturn<TApi>['data']) => void
  /** 加载状态 */
  loading: boolean
  /** 请求函数 */
  getData: (
    params?: ExtractApiParams<TApi> & { dynamicParams?: string | number },
    options?: AxiosRequestConfig
  ) => Promise<ExtractApiReturn<TApi>>
  /** 更新请求参数 */
  updateParams: (params: Partial<ExtractApiParams<TApi>>) => void
}

/**
 * 请求请求 hooks
 * @param options
 * - api: 请求函数
 * - params: 请求参数
 * - immediate: 是否立即执行，默认 true
 * - onSuccess: 成功回调
 * - onError: 失败回调
 * - onComplete: 完成回调
 * - abortPrevious: 是否取消上一次未完成的请求，默认 false
 * @returns { data, loading, getData, updateParams }
 */
export function useRequest<TApi extends (...args: any[]) => Promise<any>>(
  options: UseRequestOptions<TApi>
): UseRequestReturn<TApi> {
  const {
    api,
    params,
    immediate = true,
    onSuccess,
    onError,
    onComplete,
    clock,
    abortPrevious = false,
    dynamicParams,
  } = options

  type TData = ExtractApiReturn<TApi>
  type TParams = ExtractApiParams<TApi>

  const [data, setData] = useState<TData['data'] | null>(null)
  const [loading, setLoading] = useState(false)
  const lockRef = useRef(false)
  const abortControllerRef = useRef<AbortController | null>(null)
  const paramsRef = useRef<TParams>((params as TParams) ?? {})

  const getData = useCallback(
    async (
      requestParams?: TParams & { dynamicParams?: string | number },
      requestOptions?: AxiosRequestConfig
    ): Promise<TData> => {
      try {
        if (clock && lockRef.current) return {} as TData

        lockRef.current = true
        setLoading(true)

        if (abortPrevious && abortControllerRef.current) {
          abortControllerRef.current.abort()
        }

        abortControllerRef.current = new AbortController()

        let result: TData
        if (api.length > 2) {
          result = await (api as any)(
            requestParams?.dynamicParams ?? dynamicParams,
            requestParams ?? paramsRef.current,
            {
              ...(requestOptions ?? {}),
              signal: abortControllerRef.current.signal,
            }
          )
        } else {
          result = await (api as any)(requestParams ?? paramsRef.current, {
            ...(requestOptions ?? {}),
            signal: abortControllerRef.current.signal,
          })
        }

        if ((result as any)?.error) {
          throw (result as any).error
        }

        setData((result as any).data)
        onSuccess?.(result)
        setLoading(false)
        lockRef.current = false
        return result
      } catch (error: any) {
        if (error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED') {
          return {} as TData
        }
        setLoading(false)
        lockRef.current = false
        onError?.(error)
        throw error
      } finally {
        onComplete?.()
      }
    },
    [
      abortPrevious,
      api,
      clock,
      dynamicParams,
      onComplete,
      onError,
      onSuccess,
      params,
    ]
  )

  useEffect(() => {
    if (!immediate) return
    paramsRef.current = params as TParams
    getData(paramsRef.current)
  }, [immediate, params])

  useEffect(
    () => () => {
      abortControllerRef.current?.abort()
    },
    []
  )

  function changeData(newData: TData['data']) {
    setData(newData)
  }

  /** 更新请求参数 */
  function updateParams(update: Partial<TParams>) {
    paramsRef.current = {
      ...(paramsRef.current as object),
      ...(update as object),
    } as TParams
  }

  return {
    data,
    changeData,
    loading,
    getData,
    updateParams,
  }
}

export interface UsePageRequestOptions<
  TApi extends (...args: any) => Promise<any>,
> {
  /** 请求函数 */
  api: TApi
  /** 请求参数 */
  params?: ExtractApiParams<TApi>
  /** 是否立即执行，默认 true */
  immediate?: boolean
  /** 成功回调 */
  onSuccess?: (data: ExtractApiReturn<TApi>) => void
  /** 失败回调 */
  onError?: (error: any) => void
  /** 完成回调 */
  onComplete?: () => void
  /** 锁 */
  clock?: boolean
  /** 是否取消上一次未完成的请求，默认 false */
  abortPrevious?: boolean
  /**是否追加数据，默认 false 为替换 */
  append?: boolean
  /** 追加到前面，默认 false 为追加到后面 */
  prepend?: boolean
  /** 自定义数据合并函数，优先级高于 prepend */
  mergeData?: (oldData: any, newData: any) => any
  /** 初始页码，默认 1 */
  current?: number
  /** 每页条数，默认 10 */
  size?: number
  // 动态参数
  dynamicParams?: string | number
}
export interface UsePageRequestReturn<
  TApi extends (...args: any) => Promise<any>,
> {
  /** 响应数据 */
  data: ExtractApiReturn<TApi>['data'] | null
  /** 加载状态 */
  loading: boolean
  /** 分页信息 */
  pagination: {
    current: number
    size: number
    total: number
  }
  /** 请求函数 */
  getData: (
    params?: Partial<ExtractApiParams<TApi>>,
    options?: { reset?: boolean }
  ) => Promise<ExtractApiReturn<TApi>>
  /** 更新分页参数 */
  updatePagination: (
    params: Partial<{ current: number; size: number; total: number }>
  ) => void
  /** 重置数据 */
  resetData: () => void
  /** 更新请求参数 */
  updateParams: (params: Partial<TApi>) => void
  /** 手动修改数据 */
  changeData: (newData: ExtractApiReturn<TApi>['data']) => void
  /** 获取下一页数据 */
  getNextPageData: () => void
}
/**
 * 分页请求 hooks，支持数据追加
 * @param options
 * - api: 请求函数
 * - params: 请求参数
 * - immediate: 是否立即执行，默认 true
 * - onSuccess: 成功回调
 * - onError: 失败回调
 * - onComplete: 完成回调
 * - abortPrevious: 是否取消上一次未完成的请求，默认 false
 * - append: 是否追加数据， false 为替换
 * - prepend: 追加到前面，还是追加到后面
 * - mergeData: 自定义数据合并函数
 * - current: 初始页码，默认 1
 * - size: 每页条数，默认 10
 * - dynamicParams: 动态参数
 * @returns { data, loading, pagination, getData, updatePagination, resetData, changeData }
 */
export function usePageRequest<TApi extends (...args: any[]) => Promise<any>>(
  options: UsePageRequestOptions<TApi>
): UsePageRequestReturn<TApi> {
  const {
    api,
    params,
    immediate = true,
    onSuccess,
    onError,
    onComplete,
    clock,
    abortPrevious = false,
    append = false,
    prepend = false,
    mergeData,
    current = 1,
    size = 10,
    dynamicParams,
  } = options

  type TData = ExtractApiReturn<TApi>
  type TParams = ExtractApiParams<TApi>

  const [data, setData] = useState<TData['data'] | null>(null)
  const [loading, setLoading] = useState(false)
  const [pagination, setPagination] = useState({
    current,
    size,
    total: 0,
  })
  const paginationRef = useRef(pagination)
  const lockRef = useRef(false)
  const abortControllerRef = useRef<AbortController | null>(null)
  const paramsRef = useRef<TParams>((params as TParams) ?? {})

  const getData = async (
    requestParams?: Partial<TParams> & { dynamicParams?: string | number },
    getDataOptions?: { reset?: boolean },
    requestOptions?: AxiosRequestConfig
  ): Promise<TData> => {
    try {
      const latestPagination = paginationRef.current
      if (clock && lockRef.current) return {} as TData

      lockRef.current = true
      setLoading(true)

      if (abortPrevious && abortControllerRef.current) {
        abortControllerRef.current.abort()
      }

      abortControllerRef.current = new AbortController()

      const nextPagination = getDataOptions?.reset
        ? { current: 1, size }
        : { current: latestPagination.current, size: latestPagination.size }
      if (getDataOptions?.reset) {
        setPagination((prev) => ({ ...prev, current: 1, size: 10, total: 0 }))
        paginationRef.current = { current: 1, size, total: 0 }
      }

      const mergedParams = {
        ...(paramsRef.current as object),
        current: nextPagination.current,
        size: nextPagination.size,
        ...(requestParams as object),
      } as any

      let result: TData
      if (api.length > 2) {
        result = await (api as any)(
          requestParams?.dynamicParams ?? dynamicParams,
          mergedParams,
          {
            ...(requestOptions ?? {}),
            signal: abortControllerRef.current.signal,
          }
        )
      } else {
        result = await (api as any)(mergedParams, {
          ...(requestOptions ?? {}),
          signal: abortControllerRef.current.signal,
        })
      }

      if ((result as any)?.error) {
        throw (result as any).error
      }

      const resultData = (result as any).data

      setData((oldData: any) => {
        if (append && !getDataOptions?.reset) {
          if (mergeData) return mergeData(oldData, resultData)

          if (prepend) {
            if (resultData?.content) {
              return {
                ...resultData,
                content: [
                  ...resultData.content,
                  ...((oldData?.content as any[]) ?? []),
                ],
              }
            }
            if (Array.isArray(resultData)) {
              return [...resultData, ...((oldData as any[]) ?? [])]
            }
            return resultData
          }

          if (resultData?.content) {
            return {
              ...resultData,
              content: [
                ...((oldData?.content as any[]) ?? []),
                ...resultData.content,
              ],
            }
          }
          if (Array.isArray(resultData)) {
            return [...((oldData as any[]) ?? []), ...resultData]
          }
          return resultData
        }
        return resultData
      })

      if ((resultData as any)?.page) {
        setPagination((prev) => ({
          ...prev,
          total: (resultData as any).page.total,
        }))
      }

      onSuccess?.(result)
      setLoading(false)
      lockRef.current = false
      return result
    } catch (error: any) {
      if (error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED') {
        return {} as TData
      }
      setLoading(false)
      lockRef.current = false
      onError?.(error)
      throw error
    } finally {
      onComplete?.()
    }
  }

  const updatePagination = useCallback(
    (update: Partial<{ current: number; size: number; total: number }>) => {
      setPagination((prev) => ({
        current: update.current ?? prev.current,
        size: update.size ?? prev.size,
        total: update.total ?? prev.total,
      }))
      paginationRef.current = {
        ...paginationRef.current,
        ...update,
      }
    },
    []
  )

  const updateParams = useCallback((update: Partial<TParams>) => {
    paramsRef.current = {
      ...(paramsRef.current as object),
      ...(update as object),
    } as Partial<TParams>
  }, [])

  const resetData = useCallback(() => {
    setData(null)
    setPagination((prev) => ({ ...prev, current: 1, size }))
  }, [size])

  const changeData = (newData: TData) => {
    setData(newData)
  }

  const getNextPageData = async () => {
    if (clock && lockRef.current) {
      return
    }
    const page = paginationRef.current
    
    if (page.current >= Math.ceil(page.total / page.size)) {
      return
    }
    updatePagination({
      ...page,
      current: page.current + 1,
    })
   return await getData()
  }

  useEffect(() => {
    if (!immediate) return
    paramsRef.current = params
    getData(paramsRef.current)
  }, [immediate, params])

  useEffect(() => {
    paginationRef.current = pagination
  }, [pagination])

  useEffect(
    () => () => {
      abortControllerRef.current?.abort()
    },
    []
  )

  return {
    data,
    loading,
    pagination,
    getData,
    updatePagination,
    resetData,
    updateParams,
    changeData,
    getNextPageData,
  }
}
