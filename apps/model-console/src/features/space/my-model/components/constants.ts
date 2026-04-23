export const modelStatusTagMap: Record<
  number,
  'default' | 'success' | 'primary' | 'error' | 'warning'
> = {
  // 1：未发布
  1: 'default',
  // 2：已发布
  2: 'success',
  // 3：发布中
  3: 'primary',
  // 4：发布失败
  4: 'error',
}

// 允许执行“发布”“删除”的状态：1 未发布，4 发布失败
export const unpublishedStatusList = [1, 4]
// 允许执行“取消发布”的已发布状态：2 已发布
export const publishedStatusList = [2]
// 允许执行“取消发布”的进行中状态：3 发布中
export const publishingStatusList = [3]
/**上传模型支持的文件 */
export const uploadAcceptList = ['bin', 'safetensors', 'json', 'txt', 'md']
