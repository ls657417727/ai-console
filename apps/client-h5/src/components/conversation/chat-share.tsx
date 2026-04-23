import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { tryExtractHistoryContent } from '@/pages/agent/conversation/shared'
import { fetchHomeHistoryPage } from '@/pages/home/services/home-chat-api'
import type { HomeAttachmentPreview, HomeMessage } from '@/pages/home/types'
import { Copy, Link2, Share2 } from 'lucide-react'
import { copyText } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer'
import { toast } from '@/components/ui/sonner'
import MessageRow from '@/components/conversation/message-row'
import {
  clearChatShareSnapshot,
  getChatShareSnapshot,
  setChatShareSnapshot,
} from '@/components/conversation/chat-share-cache'
import PreviewAttachmentModal from '@/components/conversation/preview-attachment-modal'

type ChatShareProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  conversationTitle?: string
  conversationId?: string | null
  flowId?: number
  defaultSelectedIds?: number[]
  focusMessageId?: number | null
  onSubmit: (
    messageIds: number[]
  ) => Promise<{ shareId: string; url: string } | null>
}

const SHARE_HISTORY_PAGE_SIZE = 30
type ShareableMessage = HomeMessage & { rawId: number }

const getNumericMessageId = (message: HomeMessage): number | null => {
  if (typeof message.rawId === 'number' && Number.isFinite(message.rawId)) {
    return message.rawId
  }

  const parsed = Number(message.rawId ?? message.id)
  return Number.isFinite(parsed) ? parsed : null
}

const normalizeSelectedIds = (value: number[] = []) =>
  Array.from(
    new Set(
      value.filter((item) => typeof item === 'number' && Number.isFinite(item))
    )
  )

const prependUniqueHistoryMessages = (
  currentMessages: HomeMessage[],
  olderMessages: HomeMessage[]
) => {
  const existingIds = new Set(currentMessages.map((item) => item.id))
  const prependItems = olderMessages.filter((item) => !existingIds.has(item.id))
  return [...prependItems, ...currentMessages]
}

const replaceLatestHistoryPage = (
  cachedMessages: HomeMessage[],
  latestMessages: HomeMessage[]
) => {
  if (cachedMessages.length <= SHARE_HISTORY_PAGE_SIZE) {
    return latestMessages
  }

  const olderCachedMessages = cachedMessages.slice(
    0,
    Math.max(0, cachedMessages.length - SHARE_HISTORY_PAGE_SIZE)
  )
  return prependUniqueHistoryMessages(latestMessages, olderCachedMessages)
}

export default function ChatShare({
  open,
  onOpenChange,
  conversationTitle,
  conversationId,
  flowId,
  defaultSelectedIds = [],
  focusMessageId = null,
  onSubmit,
}: ChatShareProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const previousOpenRef = useRef(false)
  const drawerClosingRef = useRef(false)
  const scrollPagingReadyRef = useRef(false)
  const loadingRequestRef = useRef(false)
  const messagesRef = useRef<HomeMessage[]>([])
  const activeConversationKeyRef = useRef('')
  // 分享弹窗单独维护分页进度，避免和主会话页的缓存页码语义混用。
  const currentPageRef = useRef(1)
  const restoreScrollAfterPrependRef = useRef<{
    messageId: string
    topOffset: number
    scrollHeight: number
    scrollTop: number
  } | null>(null)
  const focusMessageRef = useRef<number | null>(null)
  const focusHandledRef = useRef(false)
  const [messages, setMessages] = useState<HomeMessage[]>([])
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [shareUrl, setShareUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [focusSearching, setFocusSearching] = useState(false)
  const [focusMessageMissing, setFocusMessageMissing] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewAttachment, setPreviewAttachment] =
    useState<HomeAttachmentPreview | null>(null)

  const shareableMessages = useMemo(() => {
    const seen = new Set<number>()

    return messages
      .filter(
        (item) =>
          (item.role === 'user' || item.role === 'assistant') && !item.pending
      )
      .map((item) => {
        const messageId = getNumericMessageId(item)
        if (messageId === null) return null
        if (seen.has(messageId)) return null
        seen.add(messageId)
        return {
          ...item,
          rawId: messageId,
        }
      })
      .filter((item): item is ShareableMessage => Boolean(item))
  }, [messages])

  const selectedMessages = useMemo(() => {
    const selectedSet = new Set(selectedIds)
    return shareableMessages.filter((item) => {
      return typeof item.rawId === 'number' && selectedSet.has(item.rawId)
    })
  }, [selectedIds, shareableMessages])

  const allSelected =
    shareableMessages.length > 0 &&
    selectedIds.length === shareableMessages.length
  const isFocusLoading = focusSearching && !focusMessageMissing

  const toggleSelectedId = (messageId: number, nextChecked?: boolean) => {
    setSelectedIds((prev) => {
      const checked =
        typeof nextChecked === 'boolean'
          ? nextChecked
          : !prev.includes(messageId)
      if (checked) {
        return prev.includes(messageId) ? prev : [...prev, messageId]
      }
      return prev.filter((id) => id !== messageId)
    })
  }

  const selectAll = () => {
    setSelectedIds(
      shareableMessages
        .map((item) => item.rawId)
        .filter((item): item is number => typeof item === 'number')
    )
  }

  const resetPreviewState = () => {
    setPreviewOpen(false)
    setPreviewAttachment(null)
    setShareUrl('')
    setSubmitting(false)
  }

  const loadMessages = async (
    mode: 'replace' | 'prepend',
    options?: {
      silent?: boolean
      preserveCachedPages?: boolean
      cachedCurrentPage?: number
      cachedHasMore?: boolean
    }
  ) => {
    if (loadingRequestRef.current) {
      return
    }

    if (
      !conversationId ||
      typeof flowId !== 'number' ||
      !Number.isFinite(flowId)
    ) {
      messagesRef.current = []
      setMessages([])
      setHasMore(false)
      setFocusSearching(false)
      currentPageRef.current = 1
      scrollPagingReadyRef.current = false
      return
    }

    // 首屏加载和程序化滚动期间先禁用顶部分页，避免打开弹窗时误触发二次请求。
    scrollPagingReadyRef.current = false
    loadingRequestRef.current = true

    // replace 固定刷新第一页；prepend 则继续向上加载更早页。
    const requestPage = mode === 'replace' ? 1 : currentPageRef.current + 1

    if (mode === 'replace') {
      if (!options?.silent) {
        setLoading(true)
      }
      setShareUrl('')
    } else {
      setLoadingMore(true)
    }

    const container = scrollRef.current
    if (mode === 'prepend' && container) {
      // 以上一条仍在视口里的消息作为锚点，prepend 后把它维持在原位置，避免视角跳到底部。

      const containerTop = container.getBoundingClientRect().top
      const messageElements = Array.from(
        container.querySelectorAll<HTMLElement>('[data-share-message-id]')
      )
      const anchorElement =
        messageElements.find((item) => {
          const rect = item.getBoundingClientRect()
          return rect.bottom > containerTop
        }) || messageElements[0]

      restoreScrollAfterPrependRef.current = {
        messageId: anchorElement?.dataset.shareMessageId || '',
        topOffset: anchorElement
          ? anchorElement.getBoundingClientRect().top - containerTop
          : 0,
        scrollHeight: container.scrollHeight,
        scrollTop: container.scrollTop,
      }
    }

    try {
      const nextMessages = await fetchHomeHistoryPage(conversationId, flowId, {
        current: requestPage,
        size: SHARE_HISTORY_PAGE_SIZE,
      })
      const normalizedMessages = nextMessages.map((item) => ({
        ...item,
        content: tryExtractHistoryContent(item.content || ''),
      }))

      const shouldPreserveCachedPages =
        mode === 'replace' &&
        options?.preserveCachedPages &&
        (options.cachedCurrentPage ?? 1) > 1

      const nextMergedMessages =
        mode === 'prepend'
          ? prependUniqueHistoryMessages(messagesRef.current, normalizedMessages)
          : shouldPreserveCachedPages
            ? replaceLatestHistoryPage(messagesRef.current, normalizedMessages)
            : normalizedMessages

      // 已缓存多页时，静默刷新第一页只替换最新一页，继续沿用原来的翻页进度和 hasMore。
      const nextCurrentPage = shouldPreserveCachedPages
        ? Math.max(1, options.cachedCurrentPage ?? 1)
        : requestPage
      const nextHasMore = shouldPreserveCachedPages
        ? Boolean(options.cachedHasMore)
        : normalizedMessages.length >= SHARE_HISTORY_PAGE_SIZE

      messagesRef.current = nextMergedMessages
      currentPageRef.current = nextCurrentPage
      setMessages(nextMergedMessages)
      setHasMore(nextHasMore)
      setChatShareSnapshot({
        conversationId,
        flowId,
        messages: nextMergedMessages,
        currentPage: nextCurrentPage,
        hasMore: nextHasMore,
      })

      if (mode === 'replace' && container) {
        requestAnimationFrame(() => {
          container.scrollTop = container.scrollHeight
          requestAnimationFrame(() => {
            scrollPagingReadyRef.current = true
          })
        })
      } else if (mode === 'replace') {
        requestAnimationFrame(() => {
          scrollPagingReadyRef.current = true
        })
      }
      if (mode === 'prepend' && !container) {
        requestAnimationFrame(() => {
          scrollPagingReadyRef.current = true
        })
      }
    } finally {
      loadingRequestRef.current = false
      if (mode === 'replace') {
        if (!options?.silent) {
          setLoading(false)
        }
      } else {
        setLoadingMore(false)
      }
    }
  }

  useEffect(() => {
    messagesRef.current = messages
  }, [messages])

  useEffect(() => {
    return () => {
      // 分享消息缓存只在当前页面生命周期内复用，组件卸载时统一清空，避免跨页面残留。
      clearChatShareSnapshot()
    }
  }, [])

  useLayoutEffect(() => {
    const pendingRestore = restoreScrollAfterPrependRef.current
    const container = scrollRef.current
    if (!pendingRestore || !container || loadingMore) return

    const containerRect = container.getBoundingClientRect()
    const anchorElement = pendingRestore.messageId
      ? container.querySelector<HTMLElement>(
          `[data-share-message-id="${CSS.escape(pendingRestore.messageId)}"]`
        )
      : null

    if (anchorElement) {
      const anchorRect = anchorElement.getBoundingClientRect()
      container.scrollTop +=
        anchorRect.top - containerRect.top - pendingRestore.topOffset
    } else {
      container.scrollTop =
        pendingRestore.scrollTop +
        (container.scrollHeight - pendingRestore.scrollHeight)
    }

    restoreScrollAfterPrependRef.current = null
    requestAnimationFrame(() => {
      scrollPagingReadyRef.current = true
    })
  }, [loadingMore, messages])

  useEffect(() => {
    const wasOpen = previousOpenRef.current
    const nextConversationKey =
      conversationId &&
      typeof flowId === 'number' &&
      Number.isFinite(flowId)
        ? `${conversationId}::${flowId}`
        : ''
    const hasConversationChanged =
      activeConversationKeyRef.current !== nextConversationKey

    if (!open) {
      drawerClosingRef.current = false
      scrollPagingReadyRef.current = false
      restoreScrollAfterPrependRef.current = null
      activeConversationKeyRef.current = ''
      currentPageRef.current = 1
      if (wasOpen) {
        setSelectedIds([])
        setFocusSearching(false)
        setFocusMessageMissing(false)
        resetPreviewState()
      }
      focusMessageRef.current = null
      focusHandledRef.current = false
      previousOpenRef.current = false
      return
    }

    const nextFocusMessageId = focusMessageId ?? defaultSelectedIds[0] ?? null
    setSelectedIds(normalizeSelectedIds(defaultSelectedIds))
    focusMessageRef.current = nextFocusMessageId
    focusHandledRef.current = false
    setFocusSearching(Boolean(nextFocusMessageId))
    setFocusMessageMissing(false)

    if (!wasOpen || hasConversationChanged) {
      drawerClosingRef.current = false
      scrollPagingReadyRef.current = false
      restoreScrollAfterPrependRef.current = null
      activeConversationKeyRef.current = nextConversationKey

      if (
        !conversationId ||
        typeof flowId !== 'number' ||
        !Number.isFinite(flowId)
      ) {
        messagesRef.current = []
        setMessages([])
        setHasMore(false)
        currentPageRef.current = 1
        previousOpenRef.current = true
        return
      }

      const cachedSnapshot = getChatShareSnapshot(conversationId, flowId)
      if (cachedSnapshot) {
        messagesRef.current = cachedSnapshot.messages
        currentPageRef.current = cachedSnapshot.currentPage
        setMessages(cachedSnapshot.messages)
        setHasMore(cachedSnapshot.hasMore)

        requestAnimationFrame(() => {
          const nextContainer = scrollRef.current
          if (!nextContainer) return
          nextContainer.scrollTop = nextContainer.scrollHeight
        })

        void loadMessages('replace', {
          silent: true,
          preserveCachedPages: true,
          cachedCurrentPage: cachedSnapshot.currentPage,
          cachedHasMore: cachedSnapshot.hasMore,
        })
      } else {
        messagesRef.current = []
        currentPageRef.current = 1
        setMessages([])
        setHasMore(true)
        void loadMessages('replace')
      }
    }

    previousOpenRef.current = true
  }, [conversationId, defaultSelectedIds, flowId, focusMessageId, open])

  const handleCopyText = async (nextShareUrl?: string) => {
    const copied = await copyText(nextShareUrl || '')
    if (copied) {
      toast.success('复制成功')
      return
    }
    toast.error('复制失败，请手动复制')
  }

  useEffect(() => {
    setShareUrl('')
  }, [selectedIds])

  useEffect(() => {
    if (!previewOpen) {
      setShareUrl('')
      setPreviewAttachment(null)
      setSubmitting(false)
    }
  }, [previewOpen])

  useEffect(() => {
    if (!open) return
    if (loading || loadingMore || loadingRequestRef.current) return

    const targetMessageId = focusMessageRef.current
    if (!targetMessageId) {
      setFocusSearching(false)
      setFocusMessageMissing(false)
      return
    }
    if (focusHandledRef.current) {
      setFocusSearching(false)
      return
    }

    const matchedMessage = shareableMessages.find(
      (item) => item.rawId === targetMessageId
    )
    if (!matchedMessage) {
      if (!hasMore) {
        focusHandledRef.current = true
        setFocusSearching(false)
        setFocusMessageMissing(true)
        return
      }

      // Keep loading older pages until the focus message is found.
      setFocusSearching(true)
      void loadMessages('prepend')
      return
    }

    const container = scrollRef.current
    if (!container) return

    requestAnimationFrame(() => {
      const targetElement = container.querySelector(
        `[data-share-message-id="${targetMessageId}"]`
      ) as HTMLDivElement | null
      if (!targetElement) return

      // Scroll the focused message into view with 16px top padding.
      const containerRect = container.getBoundingClientRect()
      const targetRect = targetElement.getBoundingClientRect()
      const nextScrollTop =
        container.scrollTop + (targetRect.top - containerRect.top) - 16
      container.scrollTop = Math.max(nextScrollTop, 0)
      focusHandledRef.current = true
      setFocusSearching(false)
      setFocusMessageMissing(false)
      requestAnimationFrame(() => {
        scrollPagingReadyRef.current = true
      })
    })
  }, [hasMore, loading, loadingMore, open, shareableMessages])

  return (
    <>
      <Drawer
        onOpenChange={(nextOpen) => {
          drawerClosingRef.current = !nextOpen
          if (!nextOpen) {
            resetPreviewState()
          }
          onOpenChange(nextOpen)
        }}
        open={open}
      >
        <DrawerContent
          className='max-h-[88vh] rounded-t-[24px] px-4 pb-6 outline-none focus:outline-none'
          onOpenAutoFocus={(event) => {
            event.preventDefault()
          }}
        >
          <DrawerHeader className='px-0 text-left'>
            <DrawerTitle className='flex items-center gap-2 text-base'>
              <Share2 className='size-4' />
              分享会话
            </DrawerTitle>
            <DrawerDescription className='text-text-primary truncate'>
              {conversationTitle || '选择需要分享的消息内容'}
            </DrawerDescription>
          </DrawerHeader>
          <div
            className='space-y-3 overflow-auto'
            onScroll={(event) => {
              const container = event.currentTarget
              if (
                drawerClosingRef.current ||
                !scrollPagingReadyRef.current ||
                !open ||
                container.scrollTop > 32 ||
                loading ||
                loadingMore ||
                loadingRequestRef.current ||
                !hasMore
              ) {
                return
              }

              void loadMessages('prepend')
            }}
            ref={scrollRef}
          >
            {isFocusLoading ? (
              <div className='text-muted-foreground py-2 text-center text-xs'>
                正在定位消息...
              </div>
            ) : null}

            {loadingMore && !isFocusLoading ? (
              <div className='text-muted-foreground py-2 text-center text-xs'>
                加载中...
              </div>
            ) : null}

            {loading && !isFocusLoading ? (
              <div className='text-muted-foreground py-8 text-center text-sm'>
                加载中...
              </div>
            ) : null}

            {!loading && !isFocusLoading && focusMessageMissing ? (
              <div className='text-muted-foreground py-8 text-center text-sm'>
                该消息不存在
              </div>
            ) : null}

            {!loading &&
            !isFocusLoading &&
            !focusMessageMissing &&
            !shareableMessages.length ? (
              <div className='text-muted-foreground py-8 text-center text-sm'>
                暂无可分享的消息内容
              </div>
            ) : null}

            {shareableMessages.map((item) => {
              const messageId = item.rawId
              const checked = selectedIds.includes(messageId)

              return (
                <div
                  className='flex items-start gap-3 px-0 pb-4'
                  data-share-message-id={messageId}
                  key={item.id}
                >
                  <Checkbox
                    checked={checked}
                    className='mt-1'
                    onCheckedChange={(nextChecked) => {
                      toggleSelectedId(messageId, nextChecked === true)
                    }}
                  />
                  <div
                    className='min-w-0 flex-1 cursor-pointer'
                    onClick={(event) => {
                      const target = event.target as HTMLElement
                      if (
                        target.closest(
                          "a, button, input, textarea, select, video, [role='button']"
                        )
                      ) {
                        return
                      }
                      toggleSelectedId(messageId)
                    }}
                  >
                    <MessageRow
                      message={item}
                      onPreviewAttachment={(attachment) => {
                        setPreviewAttachment(attachment)
                      }}
                      readonly
                    />
                  </div>
                </div>
              )
            })}
          </div>
          <div className='mt-4 flex items-center gap-2'>
            <div
              className='text-xs'
              onClick={(event) => {
                event.stopPropagation()
                if (!allSelected) {
                  selectAll()
                } else {
                  setSelectedIds([])
                }
              }}
            >
              <Checkbox
                checked={allSelected}
                className='mr-2'
                disabled={
                  !shareableMessages.length || loading || isFocusLoading
                }
                onCheckedChange={(value) => {
                  if (value) {
                    selectAll()
                  } else {
                    setSelectedIds([])
                  }
                }}
              />
              {allSelected ? '取消全选' : '全选'}
            </div>
            <Button
              className='h-11 flex-1 rounded-full'
              disabled={!selectedIds.length || loading || isFocusLoading}
              onClick={() => {
                setPreviewOpen(true)
              }}
              type='button'
            >
              预览
            </Button>
          </div>
        </DrawerContent>
      </Drawer>

      <Drawer
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            resetPreviewState()
            return
          }
          setPreviewOpen(true)
        }}
        open={previewOpen}
      >
        <DrawerContent
          className='max-h-[88vh] rounded-t-[24px] px-4 pb-6 outline-none focus:outline-none'
          onOpenAutoFocus={(event) => {
            event.preventDefault()
          }}
        >
          <DrawerHeader className='px-0 text-left'>
            <DrawerTitle className='flex items-center gap-2 text-base'>
              <Share2 className='size-4' />
              预览分享内容
            </DrawerTitle>
            <DrawerDescription>
              已选择 {selectedMessages.length} 条消息，确认后生成分享链接
            </DrawerDescription>
          </DrawerHeader>

          <div className='space-y-4 overflow-auto'>
            {!selectedMessages.length ? (
              <div className='text-muted-foreground py-8 text-center text-sm'>
                 暂无可预览的消息内容
              </div>
            ) : null}

            {selectedMessages.map((item) => {
              return (
                <div className='px-0' key={`preview-${item.id}`}>
                  <MessageRow
                    message={item}
                    onPreviewAttachment={(attachment) => {
                      setPreviewAttachment(attachment)
                    }}
                    readonly
                  />
                </div>
              )
            })}
          </div>

          {shareUrl ? (
            <div className='bg-muted/70 mt-4 rounded-lg border border-[#D6DCFF] px-3 py-3 text-sm'>
              <div className='flex items-center gap-2 font-medium'>
                <Link2 className='size-4' />
                分享链接
              </div>
              <p className='text-muted-foreground mt-2 break-all'>{shareUrl}</p>
              <Button
                className='mt-3 h-10 w-full rounded-full'
                onClick={() => {
                  void handleCopyText(shareUrl)
                }}
                type='button'
                variant='outline'
              >
                <Copy className='size-4' />
                复制链接
              </Button>
            </div>
          ) : null}

          <Button
            className='mt-4 h-10 min-h-11 rounded-full'
            disabled={!selectedIds.length || submitting}
            onClick={async () => {
              setSubmitting(true)
              const result = await onSubmit(selectedIds)
              setSubmitting(false)
              if (result?.url) {
                setShareUrl(result.url)
              }
            }}
            type='button'
          >
            {submitting ? '生成中......' : '生成分享链接'}
          </Button>
        </DrawerContent>
      </Drawer>

      <PreviewAttachmentModal
        attachment={previewAttachment}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setPreviewAttachment(null)
          }
        }}
        open={Boolean(previewAttachment)}
      />
    </>
  )
}
