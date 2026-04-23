// 页面路由级缓存数据
let remoteData: Record<string, any> = {}
// 全局缓存数据
let globalCacheData: Record<string, any> = {}

const setRemoteData = (key: string, data: any) => {
  remoteData[key] = data
}
const getRemoteData = () => {
  return remoteData
}
const resetRemoteData = () => {
  remoteData = {}
}

const setGlobalCacheData = (key: string, data: any) => {
  globalCacheData[key] = data
}
const getGlobalCacheData = (key: string) => {
  console.log('globalCacheData', globalCacheData)
  return globalCacheData[key]
}
const resetGlobalCacheData = () => {
  globalCacheData = {}
}

export {
  remoteData,
  setRemoteData,
  getRemoteData,
  resetRemoteData,
  setGlobalCacheData,
  getGlobalCacheData,
  resetGlobalCacheData,
  globalCacheData,
}
