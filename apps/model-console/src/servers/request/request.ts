import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
  type CreateAxiosDefaults,
  type GenericAbortSignal,
  type InternalAxiosRequestConfig,
} from 'axios'
import appConfig from '@/config/app'
import i18next from 'i18next'
import { debounce } from 'lodash-es'
import { toast } from 'sonner'
import { getApiBaseURL } from '@/lib/base-ur'
import {
  getCurrentPathname,
  shouldSkipLoginRedirect,
} from '@/lib/public-routes'
import { getSafeRedirectTarget } from '@/lib/redirect'
import resetUserCache from '@/lib/resetUserCache'
import { getToken } from '@/lib/token'

type ExtractData<T> = T extends { data?: infer D } ? D : T

export interface RequestResult<T> {
  data: ExtractData<T> | undefined // 这里的 data 会变成具体的类型，比如 string
  error: any
}

// 扩展AxiosResponse类型以匹配后端返回格式
export interface ApiResponse<T = unknown> {
  code: number
  message: string
  data?: T
}

axios.defaults.withCredentials = true
let abortController = new AbortController()
export const REQUEST_ABORT_REASON_SPACE_SWITCH = 'space-switch'

type AbortSignalLike = AbortSignal | GenericAbortSignal
const NO_TIMEOUT_URLS = new Set([
  '/atai-agent-training/api/model-upload-task/file/upload',
  '/atai-agent-training/api/dataset/file/upload',
])

const ERROR_TOAST_DEBOUNCE_MS = 300
const debouncedErrorToast = debounce((title: string) => {
  toast.error(title)
}, ERROR_TOAST_DEBOUNCE_MS)

export const abortAllInFlightRequests = (reason = 'manual-abort') => {
  abortController.abort(reason)
  abortController = new AbortController()
}

const mergeAbortSignals = (
  ...signals: Array<AbortSignalLike | undefined>
): AbortSignal | undefined => {
  const validSignals = signals.filter(Boolean) as AbortSignalLike[]
  if (!validSignals.length) return undefined
  if (validSignals.length === 1) return validSignals[0] as AbortSignal

  const controller = new AbortController()
  validSignals.forEach((signal) => {
    // 兼容 GenericAbortSignal 上缺失的 reason/throwIfAborted
    const aborted = (signal as AbortSignal).aborted
    const reason = (signal as AbortSignal).reason
    if (aborted) {
      controller.abort(reason)
      return
    }

    const onAbort = () => controller.abort(reason)
    // 部分旧环境没有 addEventListener，兜底处理
    if (typeof (signal as AbortSignal).addEventListener === 'function') {
      ;(signal as AbortSignal).addEventListener('abort', onAbort, {
        once: true,
      })
    } else {
      const original = (signal as any).onabort
      ;(signal as any).onabort = (...args: any[]) => {
        onAbort()
        original?.(...args)
      }
    }
  })

  return controller.signal
}

const shouldDisableTimeout = (url?: string) => {
  if (!url) return false
  const normalizedUrl = url.split('?')[0]
  return NO_TIMEOUT_URLS.has(normalizedUrl)
}

// 创建axios实例的配置
const axiosConfig: CreateAxiosDefaults = {
  baseURL: getApiBaseURL() || '/',
  timeout: import.meta.env.DEV ? 20000 : 60000,
}

export const axiosInstance: AxiosInstance = axios.create(axiosConfig)

// 请求拦截器（箭头函数写法）
axiosInstance.interceptors.request.use(
  (config: InternalAxiosRequestConfig): InternalAxiosRequestConfig => {
    if (shouldDisableTimeout(config.url)) {
      config.timeout = 0
    }
    config.signal = mergeAbortSignals(config.signal, abortController.signal)

    const token = getToken()
    if (token) {
      config.headers['app-id'] = 'app-0003' //当前应用appId
      config.headers[appConfig.localStorage.tokenKey] = token
    }
    return config
  },
  (error: AxiosError): Promise<AxiosError> => {
    return Promise.reject(error)
  }
)

const logoutCodes = (process.env.VITE_SERVICE_LOGOUT_CODES || '')
  .split(',')
  .map((code) => code.trim())

let isRelogging = false

const handleLoginExpired = () => {
  const msg = i18next.t('requestAPI.loginExpired')
  if (!isRelogging) {
    const pathname = getCurrentPathname()
    const skipRedirect = shouldSkipLoginRedirect(pathname)
    resetUserCache()
    isRelogging = true
    abortAllInFlightRequests(msg)
    if (!skipRedirect) {
      debouncedErrorToast(msg)
    }
    if (skipRedirect) {
      isRelogging = false
      return Promise.reject(msg)
    }
    const redirectTarget = getSafeRedirectTarget(window.location.href, {
      fallback: '/',
    })
    const redirectUrl = encodeURIComponent(redirectTarget)
    setTimeout(() => {
      isRelogging = false
      window.location.href = `/sign-in?redirect=${redirectUrl}`
    }, 100)
  }
  return Promise.reject(msg)
}

// 响应拦截器（箭头函数写法）
axiosInstance.interceptors.response.use(
  <T = unknown>(
    response: AxiosResponse<ApiResponse<T>>
  ): AxiosResponse<ApiResponse<T>> | Promise<never> => {
    if (response.config.responseType === 'blob' && response.status === 200) {
      //下载文件成功
      return response
    }
    const resCode = String(response.data?.code)

    if (resCode === process.env.VITE_SERVICE_SUCCESS_CODE) {
      return response
    }

    if (logoutCodes.includes(resCode)) {
      return handleLoginExpired()
    }

    const i18Msg = i18next.t(`errors.${resCode}`)
    const errorMessage =
      i18Msg === `errors.${resCode}` ? response.data.message : i18Msg
    return Promise.reject(errorMessage)
  },
  (error: AxiosError<ApiResponse>): Promise<never> => {
    if (axios.isCancel(error) || error.code === 'ERR_CANCELED') {
      return Promise.reject(error)
    }
    const resCode = String(error.response?.data?.code)
    if (error.response?.status === 401 && logoutCodes.includes(resCode)) {
      return handleLoginExpired()
    }

    return Promise.reject(error)
  }
)

export const requestInstance = async <T>(
  config: AxiosRequestConfig,
  options?: AxiosRequestConfig & {
    /**隐藏错误消息 */
    hideToast?: boolean
  }
): Promise<RequestResult<T>> => {
  try {
    const res = await axiosInstance({
      ...config,
      ...options,
    })
    // 如果后端返回 res.data，取的是 res.data.data
    // 如果 res.data 里面没有 data 字段，则回退到 res.data 本身
    const responseData = res.data
    const actualData =
      responseData && typeof responseData === 'object' && 'data' in responseData
        ? responseData.data
        : responseData

    return {
      data: actualData as ExtractData<T>,
      error: null,
    }
  } catch (error: any) {
    const { message } = (error.response?.data as any) || {}
    console.log('message', error.response)
    const status = error.response?.status
    const codeMsg =
      status && status >= 500 ? i18next.t('requestAPI.serverError') : undefined

    if ((message || codeMsg) && !options?.hideToast) {
      debouncedErrorToast(message || codeMsg)
    }
    return {
      data: undefined,
      error: error,
    }
  }
}

// 接口异常提示弹窗高阶函数（箭头函数写法）
export const captureAndAlertRequestErrorHoc = <T = any>(
  apiFunc: Promise<T>,
  iocFunc?: (error: string | Error | unknown) => void
): Promise<T | false | 'canceled'> => {
  return apiFunc.catch((error: unknown) => {
    if (error === null) {
      return false
    }

    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'ERR_CANCELED'
    ) {
      return 'canceled'
    }

    if (iocFunc) {
      iocFunc(error)
    }
    return false
  })
}
