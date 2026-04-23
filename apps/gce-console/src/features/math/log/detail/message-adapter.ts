import type { ChatChartPayload } from '@/components/chat-chart'
import type { ChatMessageType } from '@/features/space/build/flow/FlowChat/chat-type'
import type { StandardMessage } from '@/features/recommend/agent/chat/types'
import type {
  MathLogDetailConversationModule,
  MathLogDetailMessage,
} from '../type'

/**
 * 判断详情消息是否为用户消息。
 * @param message 详情消息。
 * @returns 是否为用户消息。
 */
export function isMathLogDetailUserMessage(
  message: MathLogDetailMessage
): boolean {
  return message.meta?.type === 'human'
}

/**
 * 收集详情消息中的文本块内容。
 * @param message 详情消息。
 * @returns 文本内容。
 */
export function getMathLogDetailMessageText(
  message: MathLogDetailMessage
): string {
  const textParts: string[] = []

  for (const block of message.blocks ?? []) {
    if (
      block.type === 'text'
      && typeof block.text === 'string'
      && block.text.trim()
    ) {
      textParts.push(block.text.trim())
    }
  }

  return textParts.join('\n\n')
}

/**
 * 判断输入值是否为图表载荷对象。
 * @param payload 待判断对象。
 * @returns 是否为图表载荷。
 */
function isMathLogDetailChartPayload(
  payload: unknown
): payload is ChatChartPayload {
  return Boolean(payload && typeof payload === 'object')
}

/**
 * 从详情消息块中构造图表载荷。
 * @param message 详情消息。
 * @returns 图表载荷。
 */
export function getMathLogDetailMessageChart(
  message: MathLogDetailMessage
): ChatChartPayload | null {
  for (const block of message.blocks ?? []) {
    if (
      block.type === 'visualization'
      && isMathLogDetailChartPayload(block.visualization)
    ) {
      return block.visualization
    }
  }
  return null
}

/**
 * 判断详情消息是否包含可渲染内容。
 * @param message 详情消息。
 * @returns 是否包含可渲染内容。
 */
export function hasMathLogDetailRenderableContent(
  message: MathLogDetailMessage
): boolean {
  return Boolean(
    getMathLogDetailMessageText(message)
    || getMathLogDetailMessageChart(message)
  )
}

/**
 * 提取详情消息中的 SQL 内容。
 * @param message 详情消息。
 * @returns SQL 文本。
 */
export function getMathLogDetailMessageSql(
  message: MathLogDetailMessage
): string {
  for (const block of message.blocks ?? []) {
    if (
      block.type === 'sql'
      && typeof block.text === 'string'
      && block.text.trim()
    ) {
      return block.text.trim()
    }
  }

  return ''
}

/**
 * 将详情消息按一问一答整理为模块列表。
 * @param messages 详情消息列表。
 * @returns 模块列表。
 */
export function buildMathLogDetailConversationModules(
  messages: MathLogDetailMessage[]
): MathLogDetailConversationModule[] {
  const modules: MathLogDetailConversationModule[] = []
  let pendingQuestion: MathLogDetailMessage | undefined

  for (const message of messages) {
    if (!hasMathLogDetailRenderableContent(message)) {
      continue
    }

    if (isMathLogDetailUserMessage(message)) {
      pendingQuestion = message
      continue
    }

    const questionMessage = pendingQuestion
    modules.push({
      id: questionMessage
        ? `${questionMessage.messageId}-${message.messageId}`
        : `answer-${message.messageId}`,
      question: questionMessage,
      answer: message,
    })
    pendingQuestion = undefined
  }

  return modules
}

/**
 * 将详情消息适配为 MessageItem 可消费的标准结构。
 * @param message 详情消息。
 * @returns 标准消息；无可渲染内容时返回 null。
 */
export function adaptMathLogDetailMessage(
  message: MathLogDetailMessage
): StandardMessage | null {
  const text = getMathLogDetailMessageText(message)
  const chart = getMathLogDetailMessageChart(message)
  const hasVisibleContent = Boolean(text || chart)

  if (!hasVisibleContent) {
    return null
  }

  const isUserMessage = isMathLogDetailUserMessage(message)
  const rawMessage: ChatMessageType = {
    id: message.messageId,
    message: text,
    category: message.category,
    end: true,
    isSend: isUserMessage,
    create_time: message.createdTime,
    sender: message.meta?.sender,
    liked: message.meta?.liked,
    source: message.meta?.source,
    extra: message.meta?.remark
      ? {
          remark: message.meta.remark,
        }
      : undefined,
    is_bot: !isUserMessage,
    chart: chart ?? undefined,
  }

  return {
    id: String(message.messageId),
    role: isUserMessage ? 'user' : 'assistant',
    text,
    category: message.category,
    files: [],
    chart,
    createdAt: message.createdTime,
    isEnd: true,
    raw: rawMessage,
  }
}
