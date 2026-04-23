import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import Loading from '@/components/common/loading'
import {
  portalChatConversationShareByShareIdGet,
  portalChatInfoGet,
  type BackendAppPlatformSchemaMobileChatSchemaChatMessageOut,
} from '@/servers'
import MessageRow from '@/components/conversation/message-row'
import type { WorkspaceMessage } from './types'
import EmptyComp from '@/components/common/empty-comp'
import { useAuth } from '@/context/auth-provider'
import { getImageUrlById } from '@/lib/utils'
import { useTranslation } from 'react-i18next'
import { tryExtractHistoryContent } from '../agent-chat/chat/ChatContainer'
import { parseWorkspaceMessage } from './api'

// normalizeSearchShareId: 解析并规范化 normalize Search Share Id 数据。
const normalizeSearchShareId = (value: unknown) => {
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return ''
}

const buildThinkingMarkdownContent = (answer: string, reasoning: string) => {
  const normalizedReasoning = (reasoning || '').trim()
  if (!normalizedReasoning) return answer
  const normalizedAnswer = (answer || '').trim()
  return normalizedAnswer
    ? `:::thinking\n${normalizedReasoning}\n:::\n${normalizedAnswer}`
    : `:::thinking\n${normalizedReasoning}\n:::`
}

const parseSharedMessageFiles = (
  value?: string
): WorkspaceMessage['attachments'] => {
  if (!value?.trim()) return []

  try {
    const parsed = JSON.parse(value) as Array<Record<string, unknown>>
    if (!Array.isArray(parsed)) return []

    return parsed.map((item, index) => {
      const path =
        (typeof item.path === 'string' && item.path) ||
        (typeof item.filepath === 'string' && item.filepath) ||
        (typeof item.url === 'string' && item.url) ||
        ''
      const name =
        (typeof item.name === 'string' && item.name) ||
        (typeof item.filename === 'string' && item.filename) ||
        path.split('/').pop() ||
        `file-${index + 1}`

      return {
        id: String(item.id || path || name || index),
        name,
        path,
        url:
          (typeof item.url === 'string' && item.url) ||
          path,
        type:
          (typeof item.type === 'string' && item.type) ||
          (typeof item.mimeType === 'string' && item.mimeType) ||
          undefined,
      }
    })
  } catch {
    return []
  }
}

const toSharedWorkspaceMessage = (
  item: BackendAppPlatformSchemaMobileChatSchemaChatMessageOut
): WorkspaceMessage => {
  const answerText = tryExtractHistoryContent(item.message || '')
  const reasoningText = (item.intermediateSteps || '').trim()
  const content = buildThinkingMarkdownContent(answerText, reasoningText)

  return {
    ...(parseWorkspaceMessage(item) || {} as any),
    content:content,
  }
}

// Share: 负责渲染 Share 相关界面与交互。
export default function Share() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const search = useSearch({ strict: false }) as { shareId?: unknown }
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [conversationTitle, setConversationTitle] = useState('')
  const [messages, setMessages] = useState<WorkspaceMessage[]>([])
  const shareId = useMemo(
    () => normalizeSearchShareId(search.shareId),
    [search.shareId]
  )
  const [logoUrl, setLogoUrl] = useState('')
  const { aiPortalConfig } = useAuth()
  useEffect(() => {
    const iconId = aiPortalConfig?.menuTopIcon || ''
    if (iconId) {
      getImageUrlById(iconId).then((resolvedUrl) => {
        resolvedUrl && setLogoUrl(resolvedUrl || '')
      })
    }
  }, [aiPortalConfig?.menuTopIcon])
  useEffect(() => {
    let canceled = false

    if (!shareId) {
      setMessages([])
      setConversationTitle('')
      setLoadError(t('page.share.missingShareId'))
      return
    }

    setLoading(true)
    setLoadError('')

    void (async () => {
      const { error, data } = await portalChatConversationShareByShareIdGet(shareId)
      if (canceled) return
      // _errorFn: 处理 error Fn 相关业务逻辑。
      const _errorFn = () => {
        setMessages([])
        setConversationTitle('')
        setLoadError(t('page.share.shareExpired'))
      }
      if (error || !data?.conversationId) {
        _errorFn()
        return
      }

      const conversationId = data.conversationId
      const { error: chatInfoError, data: chatInfoData } = await portalChatInfoGet({ chat_id: conversationId })
      if (chatInfoError) {
        _errorFn()
        return
      }
      if (canceled) return

      setConversationTitle(chatInfoData?.flowName || conversationId)
      setMessages((data.messages || []).sort((a,b) => a.id - b.id).map((item) => toSharedWorkspaceMessage(item)))
    })()
      .catch(() => {
        if (canceled) return
        setMessages([])
        setConversationTitle('')
        setLoadError(t('page.share.loadFailed'))
      })
      .finally(() => {
        if (!canceled) setLoading(false)
      })

    return () => {
      canceled = true
    }
  }, [shareId, t])
  // logoClick: 处理 logo Click 相关业务逻辑。
  const logoClick = () => {
    navigate({
      to: '/workspace',
      search: {},
    })
  }
  return (
    <div className='relative h-full min-h-[560px] overflow-hidden flex flex-col gap-4'>
      <header className='bg-layout p-4 flex items-center gap-4'>
        <div className='cursor-pointer' onClick={logoClick}>
          {logoUrl && <img src={logoUrl} alt='ATAI' className='h-8' />}
        </div>
        <span className='font-[500] text-[18px]'>
          {conversationTitle || t('page.share.sharePreviewTitle')}
        </span>
      </header>
      <section className='mx-auto p-4 flex w-full max-w-[900px] min-w-0 flex-1 flex-col overflow-auto'>
        <div className='mt-4 min-h-0 flex-1 overflow-y-auto pr-1'>
          {loading ? (
            <div className='flex h-full min-h-48 items-center justify-center text-text-regular'>
              <Loading
                loading
              />
            </div>
          ) : loadError ? (
            <div className='flex h-full min-h-48 items-center justify-center rounded-lg text-sm text-text-regular'>
              {loadError}
            </div>
          ) : messages.length ? (
            messages.map((item) => (
              <MessageRow key={item.id} message={item} readonly isShare />
            ))
          ) : (
            <EmptyComp></EmptyComp>
          )}
        </div>
      </section>
      {!loadError &&
        <p className='text-center text-xs text-text-regular pb-8 pt-4'>{t('page.share.tips')}</p>
      }

    </div>
  )
}
