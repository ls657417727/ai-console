import type { ChatMessageFile } from '@/features/space/build/flow/FlowChat/chat-type'
import type { ChatChartPayload } from '@/components/chat-chart'
import { RUN_LOG_CATEGORIES } from '../constants'
import type { GlobalAssistantMessage } from './types'
import { createMessageId } from './history'

/**
 * 运行时消息合并器。
 * 输入：上一帧消息列表 + tracker + 本次 WS 分片。
 * 输出：新的消息列表 + 更新后的 tracker。
 */
export type MessageMergeTracker = {
  assistantMessageId: string | null
  runLogMessageIds: Record<string, string>
}

type ApplyAssistantChunkParams = {
  prevMessages: GlobalAssistantMessage[]
  tracker: MessageMergeTracker
  category: string
  chunkText: string
  chunkReasoning: string
  thought?: string
  markEnd?: boolean
  preferNew?: boolean
  cover?: boolean
  files?: ChatMessageFile[]
  chart?: ChatChartPayload | null
  logKey?: string
}

export const applyAssistantChunk = ({
  prevMessages,
  tracker,
  category,
  chunkText,
  chunkReasoning,
  thought,
  markEnd = false,
  preferNew = false,
  cover = false,
  files,
  chart,
  logKey,
}: ApplyAssistantChunkParams): {
  messages: GlobalAssistantMessage[]
  tracker: MessageMergeTracker
} => {
  const next = [...prevMessages]
  const nextTracker: MessageMergeTracker = {
    assistantMessageId: tracker.assistantMessageId,
    runLogMessageIds: { ...tracker.runLogMessageIds },
  }

  const isRunLog = RUN_LOG_CATEGORIES.has(category)
  const normalizedText = chunkText || ''
  const normalizedReasoning = chunkReasoning || ''
  const normalizedThought = thought || ''
  const hasFiles = Array.isArray(files) && files.length > 0
  const hasChart = Boolean(chart)
  const hasContent = Boolean(
    normalizedText.trim() ||
      normalizedReasoning.trim() ||
      normalizedThought.trim() ||
      hasFiles ||
      hasChart
  )
  let index = -1

  if (isRunLog) {
    const resolvedLogKey = `${category}:${logKey || 'default'}`
    const trackedId = nextTracker.runLogMessageIds[resolvedLogKey]
    if (trackedId) {
      index = next.findIndex((item) => item.id === trackedId)
    }
    if (index < 0) {
      for (let i = next.length - 1; i >= 0; i -= 1) {
        if (
          next[i].role === 'system' &&
          next[i].category === category &&
          !next[i].end
        ) {
          index = i
          break
        }
      }
    }
    if (index < 0) {
      if (!hasContent) return { messages: next, tracker: nextTracker }
      const newId = createMessageId('system')
      next.push({
        id: newId,
        role: 'system',
        text: '',
        category: category || 'tool',
        thought: '',
        reasoning: '',
        files: [],
        chart: null,
        end: false,
        createdAt: Date.now(),
      })
      index = next.length - 1
      nextTracker.runLogMessageIds[resolvedLogKey] = newId
    }

    const current = next[index]
    const appendedThought = normalizedThought
      ? `${current.thought || ''}${current.thought ? '\n' : ''}${normalizedThought}`
      : current.thought
    const merged: GlobalAssistantMessage = {
      ...current,
      role: 'system',
      category: category || current.category,
      text: `${current.text || ''}${normalizedText}`,
      reasoning: `${current.reasoning || ''}${normalizedReasoning}`,
      thought: appendedThought,
      files: hasFiles ? files : current.files,
      chart: chart ?? current.chart ?? null,
      end: markEnd ? true : current.end,
    }

    next[index] = merged

    if (markEnd) {
      delete nextTracker.runLogMessageIds[resolvedLogKey]
      const hasMergedContent = Boolean(
          (merged.text || '').trim() ||
          (merged.reasoning || '').trim() ||
          (merged.thought || '').trim() ||
          (Array.isArray(merged.files) && merged.files.length > 0) ||
          Boolean(merged.chart)
      )
      if (!hasMergedContent) {
        next.splice(index, 1)
      }
    } else {
      nextTracker.runLogMessageIds[resolvedLogKey] = merged.id
    }
    return { messages: next, tracker: nextTracker }
  }

  if (!preferNew && nextTracker.assistantMessageId) {
    index = next.findIndex((item) => item.id === nextTracker.assistantMessageId)
  }

  if (index < 0 && !preferNew) {
    for (let i = next.length - 1; i >= 0; i -= 1) {
      if (next[i].role === 'assistant' && !next[i].end) {
        index = i
        break
      }
    }
  }

  if (index < 0 && cover) {
    for (let i = next.length - 1; i >= 0; i -= 1) {
      if (next[i].role === 'assistant') {
        index = i
        break
      }
    }
  }

  if (index < 0) {
    if (!hasContent) return { messages: next, tracker: nextTracker }
    const newId = createMessageId('assistant')
    next.push({
      id: newId,
      role: 'assistant',
      text: '',
      category: category || 'answer',
        thought: '',
        reasoning: '',
        files: [],
        chart: null,
        end: false,
        createdAt: Date.now(),
      })
    index = next.length - 1
    nextTracker.assistantMessageId = newId
  }

  const current = next[index]
  const appendedThought = normalizedThought
    ? `${current.thought || ''}${current.thought ? '\n' : ''}${normalizedThought}`
    : current.thought
  const mergeContentChunk = (currentValue: string, incomingValue: string) => {
    if (cover) return incomingValue || currentValue || ''
    if (!incomingValue) return currentValue || ''
    if (!currentValue) return incomingValue

    // 部分后端在 stream/end 阶段发送的是全量快照而不是增量，需避免重复拼接。
    if (incomingValue.startsWith(currentValue)) return incomingValue
    if (currentValue.endsWith(incomingValue)) return currentValue

    return `${currentValue}${incomingValue}`
  }
  const nextText = cover
    ? normalizedText || current.text || ''
    : mergeContentChunk(current.text || '', normalizedText)
  const nextReasoning = cover
    ? normalizedReasoning || current.reasoning || ''
    : mergeContentChunk(current.reasoning || '', normalizedReasoning)
  const merged: GlobalAssistantMessage = {
    ...current,
    role: 'assistant',
    category: category || current.category,
    text: nextText,
    reasoning: nextReasoning,
    thought: appendedThought,
    files: hasFiles ? files : current.files,
    chart: chart ?? current.chart ?? null,
    end: markEnd ? true : current.end,
  }
  next[index] = merged

  if (markEnd) {
    nextTracker.assistantMessageId = null
    const hasMergedContent = Boolean(
      (merged.text || '').trim() ||
        (merged.reasoning || '').trim() ||
        (merged.thought || '').trim() ||
        (Array.isArray(merged.files) && merged.files.length > 0) ||
        Boolean(merged.chart)
    )
    if (!hasMergedContent) {
      next.splice(index, 1)
      return { messages: next, tracker: nextTracker }
    }

    // end/end_cover 后做一次“相邻重复去重”，防止同内容消息重复入栈。
    const prevIndex = index - 1
    const prev = next[prevIndex]
    const normalizedPrevText = (prev?.text || '').trim()
    const normalizedMergedText = (merged.text || '').trim()
    const normalizedPrevReasoning = (prev?.reasoning || '').trim()
    const normalizedMergedReasoning = (merged.reasoning || '').trim()
    const normalizedPrevThought = (prev?.thought || '').trim()
    const normalizedMergedThought = (merged.thought || '').trim()
    const isDuplicateWithPrev =
      Boolean(prev) &&
      prev?.role === 'assistant' &&
      prev.end === true &&
      prev.category === merged.category &&
      normalizedPrevText === normalizedMergedText &&
      normalizedPrevReasoning === normalizedMergedReasoning &&
      normalizedPrevThought === normalizedMergedThought &&
      JSON.stringify(prev?.chart || null) === JSON.stringify(merged.chart || null)

    if (isDuplicateWithPrev && prev) {
      next[prevIndex] = {
        ...prev,
        ...merged,
        id: prev.id,
        createdAt: prev.createdAt,
      }
      next.splice(index, 1)
      return { messages: next, tracker: nextTracker }
    }
  } else {
    nextTracker.assistantMessageId = merged.id
  }

  return { messages: next, tracker: nextTracker }
}
