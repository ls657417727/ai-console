
const appConfig = {
  name:import.meta.env.DEV? '大模型-本地开发': '大模型管理平台',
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
