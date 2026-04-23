import axios, {
  AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
  type CreateAxiosDefaults,
} from 'axios'
import i18next from 'i18next'
import { toast } from 'sonner'

// 扩展AxiosResponse类型以匹配后端返回格式
export interface ApiResponse<T = any> {
  status_code: number
  status_message: string
  data: T
}

// 配置请求拦截器的类型
interface RequestInterceptor {
  remoteLoginFuc: (msg: string) => void
}

// 确保window上的全局变量有类型定义
declare global {
  interface Window {
    BASE_URL: string
    __APP_ENV__?: {
      BASE_URL: string
    }
  }
}

axios.defaults.withCredentials = true

// 创建axios实例的配置
const axiosConfig: CreateAxiosDefaults = {
  baseURL: process.env.VITE_APP_API_BASE_URL || window.BASE_URL,
  timeout: 60000,
}

export const axiosInstance: AxiosInstance = axios.create(axiosConfig)

export const requestInterceptor: RequestInterceptor = {
  remoteLoginFuc: (msg: string) => {},
}

// 请求拦截器（箭头函数写法）
axiosInstance.interceptors.request.use(
  (config: AxiosRequestConfig): AxiosRequestConfig => {
    const token = localStorage.getItem('ws_token')
    if (token && config.url && !/^\/bisheng/.test(config.url)) {
      config.headers = {
        ...config.headers,
        Authorization: `Bearer ${token}`,
      }
    }
    return config
  },
  (error: AxiosError): Promise<AxiosError> => {
    return Promise.reject(error)
  }
)

// 响应拦截器（箭头函数写法）
axiosInstance.interceptors.response.use(
  <T = any>(response: AxiosResponse): T | Promise<never> => {
    if (response.data.status_code === 200) {
      return response.data
    }

    const i18Msg = i18next.t(`errors.${response.data.status_code}`)
    const errorMessage =
      i18Msg === `errors.${response.data.status_code}`
        ? response.data.status_message
        : i18Msg

    if (response.data.status_code === 403) {
      if (response.config.method?.toLowerCase() === 'get') {
        const baseUrl = window.__APP_ENV__?.BASE_URL || window.BASE_URL
        location.href = `${baseUrl}/403`
      }
      return Promise.reject(errorMessage)
    }

    if (response.data.status_code === 10604) {
      requestInterceptor.remoteLoginFuc(response.data.status_message)
      return Promise.reject(errorMessage)
    }

    return Promise.reject(errorMessage)
  },
  (error: AxiosError): Promise<never> => {
    console.error('application error :>> ', error)

    if (error.response?.status === 401) {
      console.error('登录过期 :>> ')
      const UUR_INFO = 'UUR_INFO'
      localStorage.removeItem(UUR_INFO)
      if (localStorage.getItem(UUR_INFO)) {
        location.reload()
      }
      return Promise.reject('登录过期,请重新登录')
    }

    if (error.code === 'ERR_CANCELED') {
      return Promise.reject(error)
    }

    toast.warning(i18next.t('prompt'))
    // message({
    //   title: i18next.t('prompt'),
    //   variant: 'error',
    //   description: error.message || i18next.t('unknownError'),
    // })

    return Promise.reject(null)
  }
)

export const requestInstance = <T>(
  config: AxiosRequestConfig,
  options?: AxiosRequestConfig
): Promise<T> => {
  return axiosInstance({
    ...config,
    ...options,
  })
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

    const errorMessage =
      typeof error === 'string'
        ? error
        : error instanceof Error
          ? error.message
          : JSON.stringify(error)

    message({
      title: i18next.t('prompt'),
      variant: 'error',
      description: errorMessage,
    })

    return false
  })
}
