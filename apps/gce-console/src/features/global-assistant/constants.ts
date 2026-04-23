/**
 * 全局助手模块共享常量。
 * 该文件只放“业务常量”和“展示配置”，避免与交互逻辑耦合。
 */
import aiOptions1Img from '@/assets/imgs/ai_option_1.png'
import aiOptions2Img from '@/assets/imgs/ai_option_2.png'

export const AI_ASSISTANT_ID = 1
export const GUIDE_ASSISTANT_ID = 2
export const ASSISTANT_ID = AI_ASSISTANT_ID
export const DEFAULT_ASSISTANT_TITLE = 'AI助手'
export const GUIDE_ASSISTANT_TITLE = '使用指南助手'

export const INPUT_MAX_ROWS = 3
export const PANEL_ANIMATION_MS = 300
export const SCROLL_TO_BOTTOM_THRESHOLD = 120

export const RUN_LOG_CATEGORIES = new Set(['tool', 'flow', 'knowledge'])
export const HIDDEN_RUN_LOG_CATEGORIES = new Set(['knowledge'])

export type QuickAction = {
  title: string
  img: string
  prompt: string
  action?: 'openQuickCreateAssistant' | 'openGuideAssistant'
}

export const QUICK_ACTIONS = [
  {
    title: '一句话创建智能体',
    img: aiOptions1Img,
    prompt: '请教我如何一句话创建一个可用的智能体。',
    action: 'openQuickCreateAssistant',
  },
  {
    title: '使用指南',
    img: aiOptions2Img,
    prompt: '请给我一份当前平台的快速使用指南。',
    action: 'openGuideAssistant',
  },
] satisfies QuickAction[]
