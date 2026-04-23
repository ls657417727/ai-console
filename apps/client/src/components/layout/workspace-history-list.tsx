import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useSearch } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ChevronRight, MessageSquareText } from 'lucide-react'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  Spinner,
  cn,
  useSidebar,
} from '@gce/ui'
import {
  isAgentConversation,
  useAgentConversationLogoMap,
  useWorkspaceConversationList,
  useWorkspaceConversationNavigation,
} from '@/features/workspace/hooks/use-workspace-conversation'
import { fetchWorkspaceConversationInfo } from '@/features/workspace/api'
import {
  WORKSPACE_CONVERSATION_EVENT,
  cacheWorkspaceConversationInfo,
  type WorkspaceConversationEventDetail,
  setWorkspaceActiveConversationId,
} from '@/features/workspace/shared'
import type { WorkspaceConversation } from '@/features/workspace/types'
import LineClampTooltip from '../common/line-clamp-tooltip'
import SvgIcon from '../common/svg-icon'

export const HISTORY_MAX_ITEMS = 8
const WORKSPACE_HISTORY_OPEN_STORAGE_KEY = 'workspace.history.open'

const canUseWindow = () =>
  typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'

/**
 * 读取历史会话折叠状态。
 * 默认展开，确保首次访问可见。
 */
const getWorkspaceHistoryOpen = () => {
  if (!canUseWindow()) return true
  const raw = window.localStorage.getItem(WORKSPACE_HISTORY_OPEN_STORAGE_KEY)
  if (raw === null) return true
  return raw !== '0'
}

/**
 * 持久化历史会话折叠状态到 `localStorage`。
 */
const setWorkspaceHistoryOpen = (isOpen: boolean) => {
  if (!canUseWindow()) return
  window.localStorage.setItem(
    WORKSPACE_HISTORY_OPEN_STORAGE_KEY,
    isOpen ? '1' : '0'
  )
}

type WorkspaceHistoryListProps = {
  enabled: boolean
}

export function WorkspaceHistoryList({ enabled }: WorkspaceHistoryListProps) {
  const { t } = useTranslation()
  const openConversation = useWorkspaceConversationNavigation()
  const pathname = useLocation({ select: (location) => location.pathname })
  const search = useSearch({ strict: false }) as { dialogId?: unknown }
  const { state, setOpenMobile } = useSidebar()
  const isCollapsed = state === 'collapsed'
  const activeConversationId =
    typeof search.dialogId === 'string' && search.dialogId.trim()
      ? search.dialogId.trim()
      : null

  const [isHistoryOpen, setIsHistoryOpen] = useState(getWorkspaceHistoryOpen)
  const { loading, conversations, setConversations, reloadConversations } =
    useWorkspaceConversationList({
      pageSize: HISTORY_MAX_ITEMS,
    })
  const agentLogoMap = useAgentConversationLogoMap(conversations)
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const isHistoryOpenRef = useRef(isHistoryOpen)

  useEffect(() => {
    if (!enabled) return
    void reloadConversations()
  }, [enabled, reloadConversations])

  useEffect(() => {
    const handleWorkspaceConversationChange = (event: Event) => {
      const customEvent = event as CustomEvent<WorkspaceConversationEventDetail>
      const detail = customEvent.detail
      if (!detail) return

      if (detail.reason === 'select' || detail.reason === 'new') return
      void reloadConversations()
    }

    window.addEventListener(
      WORKSPACE_CONVERSATION_EVENT,
      handleWorkspaceConversationChange as EventListener
    )

    return () => {
      window.removeEventListener(
        WORKSPACE_CONVERSATION_EVENT,
        handleWorkspaceConversationChange as EventListener
      )
    }
  }, [reloadConversations])

  useEffect(() => {
    isHistoryOpenRef.current = isHistoryOpen
    setWorkspaceHistoryOpen(isHistoryOpen)
  }, [isHistoryOpen])

  useEffect(() => {
    if (isCollapsed || !activeConversationId || !isHistoryOpenRef.current) return
    const target = itemRefs.current[activeConversationId]
    if (!target) return
    requestAnimationFrame(() => {
      target.scrollIntoView({
        block: 'nearest',
        inline: 'nearest',
      })
    })
  }, [activeConversationId, isCollapsed, conversations])

  const isConversationPage = useMemo(
    () => pathname.startsWith('/workspace') || pathname.startsWith('/agent-chat'),
    [pathname]
  )
  const handleConversationClick = useCallback(
    async (conversation: WorkspaceConversation) => {
      let latestConversation: WorkspaceConversation | null = null
      if (!isAgentConversation(conversation)) {
        latestConversation = await fetchWorkspaceConversationInfo(
          conversation.conversationId
        )
        if (latestConversation) {
          cacheWorkspaceConversationInfo(latestConversation)
          setConversations((prev) => {
            let changed = false
            const next = prev.map((item) => {
              if (item.conversationId !== latestConversation?.conversationId) {
                return item
              }

              if (item.title === latestConversation.title) {
                return item
              }
              changed = true
              return {
                ...item,
                title: latestConversation.title,
              }
            })

            return changed ? next : prev
          })
        }
      }

      const nextConversation = latestConversation || conversation
      const isCurrentConversation =
        nextConversation.conversationId === activeConversationId

      if (!isCurrentConversation) {
        openConversation(nextConversation)
      }
      setOpenMobile(false)
      if (isCurrentConversation && pathname.startsWith('/workspace')) {
        setWorkspaceActiveConversationId(
          nextConversation.conversationId,
          'sidebar',
          'select',
          true
        )
      }
    },
    [activeConversationId, openConversation, pathname, setConversations, setOpenMobile]
  )

  if (!enabled || isCollapsed) return null

  return (
    <Collapsible
      asChild
      open={isHistoryOpen}
      onOpenChange={setIsHistoryOpen}
      className='group/sidebar-group select-none'
    >
      <SidebarGroup className='py-0'>
        <CollapsibleTrigger asChild>
          <SidebarGroupLabel className='text-xs text-text-regular transition-all duration-200 ease-in-out flex items-center justify-between gap-2 pe-1 cursor-pointer'>
            <span className='truncate'>{t('page.workspace.recentConversations')}</span>
            <ChevronRight className='size-4 shrink-0 transition-transform duration-200 group-data-[state=open]/sidebar-group:rotate-90' />
          </SidebarGroupLabel>
        </CollapsibleTrigger>

        <CollapsibleContent className='CollapsibleContent overflow-hidden transition-all'>
          <SidebarGroupContent>
            {loading ? (
              <div className='flex h-16 relative items-center justify-center text-text-regular'>
                <Spinner className='size-4' />
              </div>
            ) : conversations.length ? (
              <div className=''>
                {conversations.map((conversation) => {
                  const flowLogoId = conversation.flowLogo?.trim()
                  const flowLogoUrl = flowLogoId ? agentLogoMap[flowLogoId] : ''
                  const isActive =
                    isConversationPage &&
                    conversation.conversationId === activeConversationId

                  return (
                    <button
                      key={conversation.conversationId}
                      ref={(node) => {
                        if (!node) {
                          delete itemRefs.current[conversation.conversationId]
                          return
                        }
                        itemRefs.current[conversation.conversationId] = node
                      }}
                      type='button'
                      className={cn(
                        'flex h-9 w-full cursor-pointer items-center gap-2 rounded-md px-4 py-2 text-left transition',
                        isActive
                          ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                          : 'hover:bg-sidebar-accent/70'
                      )}
                      onClick={() => {
                        void handleConversationClick(conversation)
                      }}
                    >
                      <div className='flex shrink-0 justify-center'>
                        {isAgentConversation(conversation) && flowLogoUrl ? (
                          <img
                            src={flowLogoUrl}
                            alt=''
                            className='size-4 shrink-0 rounded-full object-cover'
                          />
                        ) : (
                          <div className='size-4 text-center flex items-center'>
                            {/* <MessageSquareText className='size-4 shrink-0 text-text-regular' /> */}
                            <SvgIcon className={
                              cn('size-4 shrink-0 text-text-regular',isActive && 'text-primary')
                            } name="chat-history"></SvgIcon>
                          </div>
                        )}
                      </div>
                      <div className='min-w-0 flex-1'>
                        <LineClampTooltip
                          lines={1}
                          className='text-sm'
                        >
                          {conversation.title}
                        </LineClampTooltip>
                      </div>
                    </button>
                  )
                })}
              </div>
            ) : (
              <div className='px-2 py-2 text-xs text-center text-text-regular'>
                {t('page.workspace.noConversations')}
              </div>
            )}
          </SidebarGroupContent>
        </CollapsibleContent>
      </SidebarGroup>
    </Collapsible>
  )
}
