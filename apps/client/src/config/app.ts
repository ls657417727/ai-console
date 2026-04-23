
const appConfig = {
  name: import.meta.env.DEV ? 'AI门户-本地开发' : 'AI门户',
  isPro: false,
  // FlowChat defaults
  dialogTips: '',
  dialogQuickSearch: '',
  uploadFileMaxSize: 100, //改成100MB
  websocketHost: import.meta.env.DEV ? import.meta.env.VITE_PLATFORM_PROXY_TARGET?.replaceAll('http://','') ||  import.meta.env.VITE_PROXY_TARGET?.replaceAll('http://','') + '/backend' || '10.10.30.24:30750/backend' : '',
  localStorage: {
    tokenKey: 'token',
    activeSpaceIdKey: 'active_space_id',
  },
}

export default appConfig
