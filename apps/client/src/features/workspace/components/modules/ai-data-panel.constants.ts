export type WorkspaceAiDataEntry = {
  id: string
  agentId?: number
  flowType?: number
  logo?: string
  title: string
  highlightTitle: string
  description: string
  tag: string
}

export const WORKSPACE_AI_DATA_STATIC_DATA: WorkspaceAiDataEntry[] = [
  {
    id: 'excel',
    title: 'Excel',
    highlightTitle: '问数',
    description: '支持 Excel、csv 的数据对话分析',
    tag: '工作流',
  },
  {
    id: 'dashboard',
    title: '仪表盘',
    highlightTitle: '问数',
    description: '支持访问图表数据问询',
    tag: '工作流',
  },
  {
    id: 'database',
    title: '数据库',
    highlightTitle: '问数',
    description: '通过自然语言为您提供专业的数据分析报告',
    tag: '工作流',
  },
]
