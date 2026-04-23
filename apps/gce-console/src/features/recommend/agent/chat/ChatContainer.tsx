import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ChatMessageType } from '@/features/space/build/flow/FlowChat/chat-type'
import { generateUUID } from '@/lib/flowCompatible'
import type { AssistantInfo, VersionVO } from '@/servers'
import { buildAssistantMessages, getAssistantMessageText } from './adapters/assistant-adapter'
import { buildFlowMessages } from './adapters/flow-adapter'
import { normalizeInteractionConfig } from '@/features/space/build/assistant/interaction-config'
import ChatLayout from './components/ChatLayout'
import MessageList from './components/MessageList'
import ChatInput from './components/ChatInput'
import FlowInputForm from './components/FlowInputForm'
import { useAssistantChat } from './hooks/useAssistantChat'
import { useFlowChat, type FlowChatFlow } from './hooks/useFlowChat'
import AppAvator from './components/Avatar'
import type { StandardMessage } from './types'
import { WarningCircleIcon } from '@phosphor-icons/react'
import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Spinner } from '@gce/ui'

const ASSISTANT_RUN_LOG_CATEGORIES = new Set(['tool', 'flow', 'knowledge'])
const ASSISTANT_SYSTEM_CATEGORIES = new Set(['divider', 'separator', 'guide'])

const buildChatErrorContent = (text: string) => (
  <div className="flex max-w-[520px] items-center gap-3 rounded-xl border border-[#f4c6c6] bg-[#fff5f5] px-4 py-3 text-[13px] text-[#e85454] dark:border-white/15 dark:bg-white/5 dark:text-white">
    <WarningCircleIcon size={18} color='#e85454' weight="duotone" />
    <span className="leading-5">{text}</span>
  </div>
)

const buildAssistantThinkingMessage = (
  messages: ChatMessageType[],
  chatId: string,
  label: string
): StandardMessage | null => {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const item = messages[i]
    if (item.isSend) continue
    const category = item.category || ''
    if (ASSISTANT_RUN_LOG_CATEGORIES.has(category) || ASSISTANT_SYSTEM_CATEGORIES.has(category)) {
      continue
    }
    const text = getAssistantMessageText(item).trim()
    const hasFiles = Array.isArray(item.files) ? item.files.length > 0 : Boolean(item.files)
    const hasChart = Boolean(item.chart)
    const hasReasoning = Boolean(item.reasoning_log?.trim())
    const hasSearchResults = Array.isArray(item.search_results) && item.search_results.length > 0
    if (!item.end && !text && !hasFiles && !hasChart && !hasReasoning && !hasSearchResults) {
      return {
        id: `assistant-thinking-${chatId || i}`,
        role: 'assistant',
        text: label,
        category: 'thinking',
        files: [],
        raw: {
          message: label,
          category: 'thinking',
          end: false,
        } as ChatMessageType,
      }
    }
    return null
  }
  return null
}

type ChatContainerProps = {
  flowType: number
  flowId: number
  assistantInfo: AssistantInfo | null
  flowInfo: VersionVO | null
  logoUrl?: string
  flowChatData: FlowChatFlow | null
  assistantWsUrl: string
  flowWsUrl: string
  guideQuestions: string[]
  guideWord: string
  assistantPayloadMode?: 'default' | 'app_share'
}

export default function ChatContainer({
  flowType,
  flowId,
  assistantInfo,
  logoUrl,
  flowChatData,
  assistantWsUrl,
  flowWsUrl,
  guideQuestions,
  guideWord,
  assistantPayloadMode = 'default',
}: ChatContainerProps) {
  const { t } = useTranslation('flow')
  const isAssistant = flowType === 3
  const isFlow = flowType === 2
  const [flowChatId, setFlowChatId] = useState(() => generateUUID(32))
  const prevFlowIdRef = useRef<number | null>(null)

  useEffect(() => {
    if (!isFlow) return
    if (prevFlowIdRef.current === null) {
      prevFlowIdRef.current = flowId
      return
    }
    if (prevFlowIdRef.current === flowId) return
    prevFlowIdRef.current = flowId
    setFlowChatId(generateUUID(32))
  }, [flowId, isFlow])

  const assistantChat = useAssistantChat({
    wsUrl: assistantWsUrl,
    flowId,
    assistantInfo,
    guideQuestions,
    guideWord,
    payloadMode: assistantPayloadMode,
  })

  const flowChat = useFlowChat({
    wsUrl: flowWsUrl,
    flow: flowChatData,
    chatId: flowChatId,
    autoRun: true,
  }) as ReturnType<typeof useFlowChat> & { inputReady: boolean }

  const assistantMessages = useMemo(() => {
    const list = buildAssistantMessages(assistantChat.messages, assistantChat.hisMessages, guideWord)
    const thinkingMessage = buildAssistantThinkingMessage(
      assistantChat.messages,
      assistantChat.chatId,
      t('chat.reasoning')
    )
    if (thinkingMessage) list.push(thinkingMessage)
    return list
  }, [assistantChat.hisMessages, assistantChat.messages, assistantChat.chatId, guideWord, t])
  const assistantInteractionConfig = useMemo(
    () => normalizeInteractionConfig(assistantInfo?.interactionConfig),
    [assistantInfo?.interactionConfig]
  )

  const flowMessages = useMemo(() => {
    const list = buildFlowMessages(flowChat.messages, flowChat.hisMessages)
    if (flowChat.thinking) {
      const thinkingText = flowChat.thinkingText?.trim()
      const shouldHideStartupThinking = flowChat.guideVisible && thinkingText === '开始'
      if (!shouldHideStartupThinking) {
        list.push({
          id: `thinking-${flowChatId}`,
          role: 'assistant',
          text: thinkingText || t('chat.workflowRunning'),
          category: 'thinking',
          files: [],
          raw: {
            message: thinkingText || t('chat.workflowRunning'),
            category: 'thinking',
            end: false,
          } as ChatMessageType,
        })
      }
    }
    return list
  }, [
    flowChat.guideVisible,
    flowChat.hisMessages,
    flowChat.messages,
    flowChat.thinking,
    flowChat.thinkingText,
    flowChatId,
    t,
  ])
  const assistantErrorContent = assistantChat.errorMessage
    ? buildChatErrorContent(assistantChat.errorMessage)
    : null
  const flowErrorContent = flowChat.errorMessage
    ? buildChatErrorContent(flowChat.errorMessage)
    : null
  const flowInitialLoading = flowChat.initializing && flowMessages.length === 0 && !flowChat.errorMessage

  if (isAssistant) {
    return (
      <ChatLayout>
        <div className="flex h-full flex-col rounded-2xl">
          <div className="flex flex-1 flex-col min-h-0">
            <MessageList
              messages={assistantMessages}
              header={(
                <div className="flex justify-center mt-6">
                  <AppAvator
                    id={assistantInfo?.name || flowId}
                    url={logoUrl || ''}
                    className=""
                  />
                </div>
              )}
              guideQuestions={guideQuestions}
              guideVisible={assistantChat.guideVisible && !assistantChat.errorMessage}
              emptyState={
                assistantErrorContent && assistantMessages.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center px-6">
                    {assistantErrorContent}
                  </div>
                ) : undefined
              }
              guideDisabled={assistantChat.inputLock.locked}
              onGuideSelect={(q) => assistantChat.sendMessage(q)}
            />
            <ChatInput
              disabled={assistantChat.inputLock.locked}
              placeholder={assistantChat.placeholder}
              allowUpload={assistantInteractionConfig.fileUpload}
              allowVoiceInput={assistantInteractionConfig.voiceInput}
              uploadMode="assistant"
              assistantPayloadMode={assistantPayloadMode}
              onSend={(value, files = []) => assistantChat.sendMessage(value, files)}
              showStop={assistantChat.stop.show}
              stopDisabled={assistantChat.stop.disable}
              onStop={assistantChat.stopRun}
            />
          </div>
        </div>
      </ChatLayout>
    )
  }

  if (isFlow) {
    return (
      <ChatLayout>
        <div className="flex h-full flex-col rounded-2xl">
          <div className="flex flex-1 flex-col min-h-0">

            <MessageList
              messages={flowMessages}
              header={(
                <div className="mt-6 flex flex-col items-center gap-2">
                  <AppAvator
                    id={flowChatData?.name || flowId}
                    url={logoUrl || ''}
                    className=""
                  />
                  {flowChat.sensitiveAuthAuthorized && (
                    <span className="text-[11px] text-text-regular dark:text-white/60">
                      {t('chat.sensitiveAuthAuthorizedTag')}
                    </span>
                  )}
                </div>
              )}
              emptyState={flowInitialLoading ? (
                <div className="flex flex-1 items-center justify-center px-6 pt-16">
                  <Spinner />
                </div>
              ) : flowErrorContent ? (
                <div className="flex flex-1 items-center justify-center px-6">
                  {flowErrorContent}
                </div>
              ) : (
                <div className="flex-1" />
              )}
              guideQuestions={flowChat.guideQuestions}
              guideVisible={flowChat.guideVisible && !flowChat.errorMessage}
              guideDisabled={flowChat.inputLock.locked}
              onGuideSelect={(q) => flowChat.sendMessage(q)}
            />
            {flowChat.inputReady ? (
              <ChatInput
                disabled={flowChat.inputLock.locked}
                placeholder={flowChat.placeholder}
                allowUpload
                uploadAccepts={flowChat.accepts}
                onSend={(value, files = []) => {
                  flowChat.sendMessage(value, files.map((f) => f.path), files.map((f) => f.name))
                }}
                showStop={flowChat.stop.show}
                stopDisabled={flowChat.stop.disable}
                onStop={flowChat.stopRun}
                showRestart={!flowChat.stop.show}
                restartDisabled={flowChat.restarted}
                onRestart={flowChat.handleRestart}
                inputForm={flowChat.inputForm ? <FlowInputForm data={flowChat.inputForm} /> : null}
              />
            ) : (
              <div className='w-full px-[2px] pt-4'>
                <div className='min-h-[56px]' />
              </div>
            )}

            <Dialog
              open={flowChat.sensitiveAuthConfirmOpen}
              onOpenChange={(open) => {
                if (!open) {
                  flowChat.dismissSensitiveAuthConfirm()
                }
              }}
            >
              <DialogContent className="sm:max-w-[420px]">
                <DialogHeader>
                  <DialogTitle>{t('chat.sensitiveAuthConfirmTitle')}</DialogTitle>
                  <DialogDescription>
                    {t('chat.sensitiveAuthConfirmDescription')}
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={flowChat.dismissSensitiveAuthConfirm}
                  >
                    {t('chat.sensitiveAuthConfirmCancel')}
                  </Button>
                  <Button onClick={flowChat.confirmSensitiveAuth}>
                    {t('chat.sensitiveAuthConfirmAction')}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Dialog
              open={flowChat.sensitiveAuthQrOpen}
              onOpenChange={(open) => {
                if (open) return
              }}
            >
              <DialogContent
                close={false}
                className="sm:max-w-[420px]"
                onEscapeKeyDown={(event) => event.preventDefault()}
                onPointerDownOutside={(event) => event.preventDefault()}
              >
                <DialogHeader>
                  <DialogTitle>{t('chat.sensitiveAuthQrTitle')}</DialogTitle>
                  <DialogDescription>
                    {t('chat.sensitiveAuthQrDescription')}
                  </DialogDescription>
                </DialogHeader>

                <div className="flex min-h-[260px] items-center justify-center rounded-md border border-dashed border-[#D8DEE8] bg-[#F8FAFD] p-4 dark:border-white/10 dark:bg-white/5">
                  {flowChat.sensitiveAuthQrCode ? (
                    <img
                      src={flowChat.sensitiveAuthQrCode}
                      alt={t('chat.sensitiveAuthQrAlt')}
                      className="h-56 w-56 rounded bg-white p-2"
                    />
                  ) : flowChat.sensitiveAuthRequesting ? (
                    <div className="flex flex-col items-center gap-3 text-sm text-[#5F6873] dark:text-white/70">
                      <Spinner />
                      <span>{t('chat.sensitiveAuthQrLoading')}</span>
                    </div>
                  ) : (
                    <span className="text-sm text-[#5F6873] dark:text-white/70">
                      {t('chat.sensitiveAuthQrUnavailable')}
                    </span>
                  )}
                </div>

                {flowChat.sensitiveAuthPolling && (
                  <div className="text-xs text-[#5F6873] dark:text-white/60">
                    {t('chat.sensitiveAuthPollingText')}
                  </div>
                )}

                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={flowChat.cancelSensitiveAuth}
                  >
                    {t('chat.sensitiveAuthCancelAuthorization')}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </ChatLayout>
    )
  }

  return (
    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
      {t('chat.invalidFlowType')}
    </div>
  )
}
