import type { PortalFlowDetailVO } from '@/servers'
import type { WorkspaceAttachmentPreview } from '@/features/workspace/types'
import type { ChatMessagePayload } from '../chat-message-types'
import type { AiDataScene, AttachmentRef, StandardMessage } from '../types'
import { MESSAGE_CATEGORY_ENUM } from './enums'
import type {
  DispatchOutputMessageEventParams,
  MessageChooseType,
  MessageChooseValue,
} from './type'

const AI_DATA_SCENES: AiDataScene[] = ['dashboard', 'excel', 'database']

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const toTrimmedString = (value: unknown) =>
  typeof value === 'string' ? value.trim() : ''

const safeJsonParse = (value: string) => {
  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}

const tryParseObject = (value: unknown): Record<string, unknown> | null => {
  if (isRecord(value)) return value
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed) return null
  const parsed = safeJsonParse(trimmed)
  return isRecord(parsed) ? parsed : null
}

/**
 * parseMessagePayload: 解析标准消息中的结构化 payload。
 * @param message 标准消息对象。
 * @returns 结构化 payload；若消息主体为字符串则返回 null。
 */
export const parseMessagePayload = (
  message: StandardMessage
): ChatMessagePayload | null =>
  typeof message.raw.message === 'string'
    ? null
    : (message.raw.message as ChatMessagePayload)

/**
 * isChooseMessageCategory: 判断消息是否属于交互选择分类。
 * @param category 消息分类。
 * @returns 是否为选择/输入交互消息。
 */
export const isChooseMessageCategory = (category: string): boolean =>
  category === MESSAGE_CATEGORY_ENUM.outputWithChooseMsg ||
  category === MESSAGE_CATEGORY_ENUM.outputWithInputMsg

/**
 * resolveChooseMessageType: 根据消息分类映射交互类型。
 * @param category 消息分类。
 * @returns 交互类型。
 */
export const resolveChooseMessageType = (
  category: string
): MessageChooseType =>
  category === MESSAGE_CATEGORY_ENUM.outputWithInputMsg ? 'input' : 'choose'

/**
 * dispatchOutputMessageEvent: 派发交互消息输出事件。
 * @param params 派发事件所需参数。
 * @returns 无返回值。
 */
export const dispatchOutputMessageEvent = ({
  payload,
  message,
  value,
}: DispatchOutputMessageEventParams): void => {
  if (!payload.key || !payload.node_id) return
  const event = new CustomEvent('outputMsgEvent', {
    detail: {
      nodeId: payload.node_id,
      message: message.raw,
      data: {
        [payload.key]: value,
      },
    },
  })
  document.dispatchEvent(event)
}

/**
 * resolveChooseInputDefaultValue: 计算输入型交互的默认值。
 * @param payload 消息结构化数据。
 * @param selected 当前已选值。
 * @returns 输入框默认文本。
 */
export const resolveChooseInputDefaultValue = (
  payload: ChatMessagePayload | null,
  selected: MessageChooseValue | ''
): string => {
  if (typeof payload?.input_msg === 'string') return payload.input_msg
  return typeof selected === 'string' ? selected : ''
}

/**
 * buildMessageMetaText: 合并 thought 与 reasoning 文本。
 * @param thought 思考文本。
 * @param reasoning 推理文本。
 * @returns 用于展示的合并文本。
 */
export const buildMessageMetaText = (
  thought?: string,
  reasoning?: string
): string =>
  [thought, reasoning]
    .map((item) => (item || '').trim())
    .filter(Boolean)
    .join('\n\n')

/**
 * buildWorkspaceAttachmentPreviews: 将附件映射为工作区附件预览结构。
 * @param files 聊天附件列表。
 * @returns 统一后的附件预览列表。
 */
export const buildWorkspaceAttachmentPreviews = (
  files: AttachmentRef[]
): WorkspaceAttachmentPreview[] =>
  files.map((file, index) => ({
    id: `${file.name || 'attachment'}-${file.path || file.url || index}`,
    name: file.name || 'attachment',
    path: file.path,
    url: file.url,
    type: file.type,
  }))

/**
 * 从 workflow 详情扩展字段里识别 AI 问数场景。
 * 当前只在 UI 层使用，用来决定 dashboard / excel / database 的页面形态。
 */
export const getAiDataScene = (
  value: PortalFlowDetailVO
): AiDataScene | undefined => {
  const source = tryParseObject(value)
  if (!source) return undefined
  const tagKyes = Array.isArray(source.tagKeys) ? source.tagKeys : []
  const candidates = [...tagKyes]

  for (const candidate of candidates) {
    const normalized = toTrimmedString(candidate).toLowerCase() as AiDataScene
    if (AI_DATA_SCENES.includes(normalized)) return normalized
  }

  return undefined
}
