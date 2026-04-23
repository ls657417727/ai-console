import type { WorkbenchAgentInfo } from '@/servers'

export type TabValue = 'app-home' | 'app-other' | 'pc-home' | 'pc-other'

export type ClientConfigModelOption = {
  modelId: number
  modelName: string
}

export type PortalAgentItem = {
  id: number
  name: string
  logo?: string
  flowType: number
}

export type PcHomeFormValues = {
  topTitle: string
  inputPlaceholder: string
  menuTopIcon: string
  avatar: string
  modelIds: number[]
  footerAgentList: WorkbenchAgentInfo[]
}

export type PcOtherFormValues = {
  pcLoginLogo: string
}

export type AppHomeFormValues = {
  topTitle: string
  menuTopIcon?: string
  avatar: string
  slogan: string
  recommendedAgentsSwitch: boolean
  recommendedAgents: PortalAgentItem[]
  recommendedQuestionsSwitch: boolean
  recommendedQuestions: string[]
  inputPlaceholder: string
}

export type AppOtherFormValues = {
  agentList: PortalAgentItem[]
}
