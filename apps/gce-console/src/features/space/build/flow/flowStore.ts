import { create } from 'zustand'
import { type WorkFlow } from './flow'

type Notification = {
  title: string
  description: string
  type: 'success' | 'error' | 'info' | 'warning' // 消息类型
}

type State = {
  flow: WorkFlow | null
  fitView: boolean
  runCache: Record<string, Record<string, string>>
  notifications: Notification[]
}

type Actions = {
  setFlow: (flow: WorkFlow | null) => void
  uploadFlow: (file?: File) => void
  setFitView: () => void
  // updateNode: (id: string, data: any) => void;
  setRunCache: (nodeId: string, keyInput: Record<string, string>) => void
  clearRunCache: () => void
  addNotification: (notification: Notification) => void
  clearNotifications: () => void
}

const useFlowStore = create<
  State & Actions
>((set) => ({
  flow: null,
  fitView: false,
  runCache: {},
  notifications: [], // 消息队列
  setFlow: (newFlow) => set({ flow: newFlow }),
  setFitView: () => set((state) => ({ fitView: !state.fitView })),
  uploadFlow(file?: File) {
    // 导入工作流
  },
  // 添加消息到队列
  addNotification: (notification) =>
    set((state) => ({
      notifications: [notification, ...state.notifications],
    })),
  // 清空消息队列
  clearNotifications: () => set({ notifications: [] }),
  // 运行缓存
  setRunCache: (nodeId, keyInput) => {
    set((state) => ({
      runCache: {
        ...state.runCache,
        [nodeId]: keyInput,
      },
    }))
  },
  clearRunCache: () => set({ runCache: {} }),
}))

export default useFlowStore
