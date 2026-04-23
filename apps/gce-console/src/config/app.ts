
const appConfig = {
  name:import.meta.env.DEV? '地心引擎-本地开发': '地心引擎',
  isPro: false,
  // FlowChat defaults
  dialogTips: '',
  dialogQuickSearch: '',
  uploadFileMaxSize: 200,
  websocketHost: '',
  localStorage: {
    tokenKey: 'token',
    activeSpaceIdKey: 'active_space_id',
  },
}

export default appConfig
