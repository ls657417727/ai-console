import appConfig from '@/config/app'
import { getCookie, removeCookie, setCookie } from '@gce/sso-utils/cookies'

const canUseLocalStorage = () =>
  typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'

const TOKEN_KEY = appConfig.localStorage.tokenKey
const TOKEN_CHANGE_EVENT = 'atai-client-h5-token-change'

const notifyTokenChange = () => {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(TOKEN_CHANGE_EVENT))
}

/** 获取当前 token（localStorage 优先；没有时回退 cookie） */
export const getToken = () => {
  const storageToken = canUseLocalStorage()
    ? localStorage.getItem(TOKEN_KEY) || undefined
    : undefined
  if (storageToken) return storageToken
  return getCookie(TOKEN_KEY) || undefined
}

/** 设置 token；写入 localStorage 和 cookie，传空值时清除 */
export const setToken = (token?: string | null) => {
  if (!token) {
    if (canUseLocalStorage()) {
      localStorage.removeItem(TOKEN_KEY)
    }
    removeCookie(TOKEN_KEY)
    notifyTokenChange()
    return
  }
  if (canUseLocalStorage()) {
    localStorage.setItem(TOKEN_KEY, token)
  }
  setCookie(TOKEN_KEY, token)
  notifyTokenChange()
}

/** 清除 token（localStorage 和 cookie） */
export const clearToken = () => {
  if (canUseLocalStorage()) {
    localStorage.removeItem(TOKEN_KEY)
  }
  removeCookie(TOKEN_KEY)
  notifyTokenChange()
}

export const subscribeTokenChange = (listener: () => void) => {
  if (typeof window === 'undefined') {
    return () => {}
  }

  window.addEventListener(TOKEN_CHANGE_EVENT, listener)
  window.addEventListener('storage', listener)

  return () => {
    window.removeEventListener(TOKEN_CHANGE_EVENT, listener)
    window.removeEventListener('storage', listener)
  }
}
