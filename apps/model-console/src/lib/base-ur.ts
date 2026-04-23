
/**获取api基础路径 */
export const getApiBaseURL  = () => {
  if(import.meta.env.DEV) {

    return __APP_ENV__.BASE_URL || ''
  }
  return window.serverConfig.BASE_URL || ''
}

export const getApiBasePath = () => {
  const rawUrl = getApiBaseURL() || ''
  if (!rawUrl || rawUrl === '/') return ''

  let path = rawUrl
  if (/^https?:\/\//i.test(rawUrl)) {
    try {
      path = new URL(rawUrl).pathname || ''
    } catch {
      return ''
    }
  }

  if (!path) return ''
  if (!path.startsWith('/')) path = `/${path}`
  if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1)
  return path
}

/**获取ai门户pc端的域名 */
export const getClientAppDomain = () => {
  if (import.meta.env.DEV) {
    return import.meta.env.VITE_CLIENT_APP_DOMAIN || '/'
  }
  return window.serverConfig.CLIENT_DOMAIN || ''
}
/**获取ai门户移动端的域名 */
export const getClientH5AppDomain = () => {
  if (import.meta.env.DEV) {
    return import.meta.env.VITE_CLIENT_H5_APP_DOMAIN || '/'
  }
  return window.serverConfig.CLIENT_H5_DOMAIN || ''
}
/**获取atai的域名 */
export const getAtaiAppDomain = () => {
  if (import.meta.env.DEV) {
    return import.meta.env.VITE_ATAI_APP_DOMAIN || '/'
  }
  return window.serverConfig.ATAI_DOMAIN || ''
}
