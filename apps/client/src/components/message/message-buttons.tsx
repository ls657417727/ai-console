import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Button, Checkbox, Textarea } from '@gce/ui'
import { useTranslation } from 'react-i18next'
import DialogComp from '@/components/common/dialog'
import {
  portalChatCommentPost,
  portalChatCopiedPost,
  portalChatLikedPost,
  type ChatInput,
} from '@/servers'
import { useToast } from '@/hooks/use-toast'
import MessageIcon from './message-icon'

const MESSAGE_BUTTON_STATE_EVENT = 'message-buttons:state-change'

type MessageButtonStateDetail = {
  messageId: number
  liked: ThumbsState
}

const enum ThumbsState {
  Default = 0,
  ThumbsUp,
  ThumbsDown,
}

type MessageButtonsProps = {
  id: number | string | null | undefined
  message?: any
  text?: string
  onCopy?: () => void
  data?: number | boolean
  onUnlike?: (id: number | string | null | undefined) => void
  onRegenerate?: (id: number | string | null | undefined) => void
  children?: ReactNode
  hideMessageButtons?: string[]
}

const DISLIKE_REASON_KEYS = [
  'page.workspace.feedback.reasons.generatedContentError',
  'page.workspace.feedback.reasons.expressionUnclear',
  'page.workspace.feedback.reasons.intentMisunderstood',
  'page.workspace.feedback.reasons.noContextAssociation',
  'page.workspace.feedback.reasons.tooVerbose',
  'page.workspace.feedback.reasons.tooConcise',
  'page.workspace.feedback.reasons.tooSlow',
] as const

const normalizeState = (value?: number | boolean) => {
  if (typeof value === 'number') return value
  return value ? ThumbsState.ThumbsUp : ThumbsState.Default
}

export default function MessageButtons({
  id,
  onCopy,
  data,
  onUnlike,
  onRegenerate,
  message:messageObj,
  children = null,
  hideMessageButtons = [],
}: MessageButtonsProps) {
  const { t } = useTranslation()
  const { message } = useToast()
  const [state, setState] = useState<ThumbsState>(normalizeState(data))
  const [copied, setCopied] = useState(false)
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [feedbackReasonKeys, setFeedbackReasonKeys] = useState<string[]>([])
  const [feedbackExtra, setFeedbackExtra] = useState('')
  const [submittingFeedback, setSubmittingFeedback] = useState(false)

  const messageId = useMemo(() => {
    if (typeof id === 'number') return id
    const parsed = Number(id)
    return Number.isFinite(parsed) ? parsed : null
  }, [id])

  useEffect(() => {
    setState(normalizeState(data))
  }, [data])

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (messageId === null) return

    const handleStateChange = (event: Event) => {
      const customEvent = event as CustomEvent<MessageButtonStateDetail>
      if (!customEvent.detail) return
      if (customEvent.detail.messageId !== messageId) return
      setState(customEvent.detail.liked)
    }

    window.addEventListener(
      MESSAGE_BUTTON_STATE_EVENT,
      handleStateChange as EventListener
    )

    return () => {
      window.removeEventListener(
        MESSAGE_BUTTON_STATE_EVENT,
        handleStateChange as EventListener
      )
    }
  }, [messageId])

  const syncState = (nextState: ThumbsState) => {
    setState(nextState)
    if (messageId !== null && typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent<MessageButtonStateDetail>(MESSAGE_BUTTON_STATE_EVENT, {
          detail: {
            messageId,
            liked: nextState,
          },
        })
      )
    }
  }

  const resetFeedbackForm = () => {
    setFeedbackReasonKeys([])
    setFeedbackExtra('')
  }

  const handleLikeClick = () => {
    if (messageId === null) return
    const nextState =
      state === ThumbsState.ThumbsUp ? ThumbsState.Default : ThumbsState.ThumbsUp
    syncState(nextState)
    console.log('message',messageObj)
    const is_success =  messageObj.raw?.extra?.visualization
    const is_sql = messageObj.raw?.extra?.visualization?.tabs.sql
    void portalChatLikedPost({
      message_id: messageId,
      liked: nextState,
      is_success: is_success?1:0,
      is_sql: is_sql?1:0
    } as ChatInput)
  }

  const handleUnlikeClick = () => {
    if (messageId === null) return
    if (state === ThumbsState.ThumbsDown) {
      syncState(ThumbsState.Default)
      void portalChatLikedPost({
        message_id: messageId,
        liked: ThumbsState.Default,
      })
      return
    }
    setFeedbackOpen(true)
  }

  const toggleFeedbackReason = (reasonKey: string, checked: boolean) => {
    setFeedbackReasonKeys((prev) => {
      if (checked) {
        if (prev.includes(reasonKey)) return prev
        return [...prev, reasonKey]
      }
      return prev.filter((item) => item !== reasonKey)
    })
  }

  const handleSubmitUnlike = async () => {
    if (messageId === null) return
    const extraReason = feedbackExtra.trim()
    const hasReason = feedbackReasonKeys.length > 0 || Boolean(extraReason)
    if (!hasReason) {
      message({
        variant: 'error',
        description: t('page.workspace.feedback.reasonRequired'),
      })
      return
    }

    const reasonText = feedbackReasonKeys.map((key) => t(key))
    const comment = [...reasonText, extraReason].filter(Boolean).join('; ')

    setSubmittingFeedback(true)

    // t('page.workspace.feedback.submitFailed')
    const { error, data } = await portalChatCommentPost({
      message_id: messageId,
      liked: ThumbsState.ThumbsDown,
      comment,
    })
    setSubmittingFeedback(false)
    if (!error) {
      syncState(ThumbsState.ThumbsDown)
      onUnlike?.(id)
      setFeedbackOpen(false)
      resetFeedbackForm()
      message({
        variant: 'success',
        description: t('common.submitSuccess'),
      })
    }
  }

  const handleCopy = () => {
    setCopied(true)
    onCopy?.()
    setTimeout(() => {
      setCopied(false)
    }, 500)

    if (messageId === null) return
    void portalChatCopiedPost({ message_id: messageId })
  }

  return (
    <>
      <div className='flex gap-1 opacity-100 group-hover:opacity-100 transition-opacity'>
        {children}
        {!hideMessageButtons.includes('copy') && (
          <MessageIcon
            type='copy'
            className={`cursor-pointer ${copied && 'text-primary hover:text-primary'}`}
            onClick={handleCopy}
          />
        )}
        {!hideMessageButtons.includes('create') && (
          <MessageIcon
            type='create'
            className='cursor-pointer'
            onClick={() => onRegenerate?.(id)}
          />
        )}
        {!hideMessageButtons.includes('like') && (
          <MessageIcon
            type='like'
            className={`cursor-pointer fill-none ${state === ThumbsState.ThumbsUp && 'text-primary hover:text-primary fill-primary'}`}
            onClick={handleLikeClick}
          />
        )}
        {!hideMessageButtons.includes('unLike') && (
          <MessageIcon
            type='unLike'
            className={`cursor-pointer fill-none ${state === ThumbsState.ThumbsDown && 'text-primary hover:text-primary fill-primary'}`}
            onClick={handleUnlikeClick}
          />
        )}
      </div>

      <DialogComp
        open={feedbackOpen}
        setOpen={(open) => {
          if (submittingFeedback) return
          setFeedbackOpen(open)
          if (!open) resetFeedbackForm()
        }}
        title={t('page.workspace.feedback.title')}
        className='sm:w-[320px]'
        boxClassName='space-y-4'
        customFooterRender={() => (
          <Button
            type='button'
            className='w-full'
            onClick={handleSubmitUnlike}
            disabled={submittingFeedback}
          >
            {submittingFeedback
              ? t('page.workspace.feedback.submitting')
              : t('common.submit')}
          </Button>
        )}
      >
        <div className='space-y-2'>
          {DISLIKE_REASON_KEYS.map((reasonKey) => (
            <label
              key={reasonKey}
              className='flex cursor-pointer items-center gap-2 text-sm text-foreground'
            >
              <Checkbox
                checked={feedbackReasonKeys.includes(reasonKey)}
                onCheckedChange={(checked) =>
                  toggleFeedbackReason(reasonKey, Boolean(checked))
                }
              />
              <span>{t(reasonKey)}</span>
            </label>
          ))}
        </div>

        <Textarea
          value={feedbackExtra}
          onChange={(event) => setFeedbackExtra(event.target.value)}
          rows={4}
          placeholder={t('page.workspace.feedback.otherPlaceholder')}
        />
      </DialogComp>
    </>
  )
}
