import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import CollectButton from "@/components/common/collect-button";
import Loading from "@/components/common/loading";
import ScrollToBottomButton from "@/components/common/scroll-to-bottom-button";
import ChatShare from "@/components/conversation/chat-share";
import InputContainer from "@/components/conversation/input-container";
import MessageRow from "@/components/conversation/message-row";
import PreviewAttachmentModal from "@/components/conversation/preview-attachment-modal";
import { useMessageReadAloud } from "@/components/conversation/use-message-read-aloud";
import SvgIcon from "@/components/common/svg-icon";
import { useAuth } from "@/context/auth-provider";
import { cn, getImageUrlById } from "@/lib/utils";
import type { UseHomeChatResult } from "@/pages/home/hooks/use-home-chat";
import type { HomeAttachmentPreview } from "@/pages/home/types";
import { getAgentConversationPath } from "@/pages/agent/conversation/shared";
import { useTranslation } from "react-i18next";
import {
  mobileApiPortalAgentSquareAssistantDetailGet,
  mobileApiPortalAgentSquareFlowDetailGet,
  mobileApiPortalAgentSquareSelectedGet,
} from "@/servers";
import DefaultAgentPng from "@/assets/imgs/home/default-agent.png";
import History, { type HistoryRef } from "./history";

type RecommendedAgentCard = {
  flowId: number;
  flowType: number;
  title: string;
  logoUrl?: string;
};

type ChatContainerProps = {
  chat: UseHomeChatResult;
};

export default function ChatContainer({ chat }: ChatContainerProps) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const readAloud = useMessageReadAloud();
  const messageListRef = useRef<HTMLDivElement | null>(null);
  const historyDrawerRef = useRef<HistoryRef | null>(null);
  const autoScrollToBottomRef = useRef(true);
  const prevSendingRef = useRef(false);
  const lastScrollTopRef = useRef(0);
  const restoreScrollAfterPrependRef = useRef<{
    messageId: string;
    topOffset: number;
    scrollHeight: number;
    scrollTop: number;
  } | null>(null);
  const { aiPortalConfig } = useAuth();

  const [assistantAvatarUrl, setAssistantAvatarUrl] = useState("");
  const [conversationAvatarUrl, setConversationAvatarUrl] = useState("");
  const [previewAttachment, setPreviewAttachment] =
    useState<HomeAttachmentPreview | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareDefaultSelectedIds, setShareDefaultSelectedIds] = useState<number[]>([]);
  const [shareFocusMessageId, setShareFocusMessageId] = useState<number | null>(null);
  const [collectSubmitting, setCollectSubmitting] = useState(false);
  const [openDrawerVisible, setOpenDrawerVisible] = useState(false);
  const [renderAgentList, setRenderAgentList] = useState<RecommendedAgentCard[]>([]);
  const [renderAgentLoading, setRenderAgentLoading] = useState(false);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);

  const isFreshConversation =
    !chat.activeConversationId && !chat.historyLoading && chat.messages.length === 0;
  const title = aiPortalConfig?.topTitle || "AI应用门户";
  const slogan = aiPortalConfig?.slogan || "任何想法都可以问 AI，陪你一起探索！";

  const recommendAgentList = useMemo(() => {
    if (aiPortalConfig?.recommendedAgentsSwitch) return [];
    return (
      aiPortalConfig?.recommendedAgents?.map((item) => ({
        ...item,
      })) || []
    );
  }, [aiPortalConfig?.recommendedAgents, aiPortalConfig?.recommendedAgentsSwitch]);

  const recommendedQuestions = useMemo(() => {
    if (aiPortalConfig?.recommendedQuestionsSwitch) {
      return [];
    }

    return Array.from(
      new Set(
        (aiPortalConfig?.recommendedQuestions || [])
          .map((item) => item?.trim())
          .filter((item): item is string => Boolean(item)),
      ),
    ).slice(0, 3);
  }, [aiPortalConfig?.recommendedQuestions, aiPortalConfig?.recommendedQuestionsSwitch]);

  const userFallback = useMemo(() => {
    const seed =
      chat.currentUser.nickname ||
      chat.currentUser.name ||
      chat.currentUser.username ||
      "我";
    return Array.from(seed)[0] || "我";
  }, [chat.currentUser]);

  useEffect(() => {
    let cancelled = false;

    const loadRecommendedAgents = async () => {
      if (aiPortalConfig?.recommendedAgentsSwitch && recommendAgentList.length === 0) {
        // 开启智能推荐时，首页直接走推荐接口。
        setRenderAgentLoading(true);
        const { error, data } = await mobileApiPortalAgentSquareSelectedGet({
          current:1,size:4
        });
        setRenderAgentLoading(false);
        if (cancelled || error) {
          return;
        }
        setRenderAgentLoading(true)
        const resList = (data?.content || []).slice(0, 4);
        const result: RecommendedAgentCard[] = [];
        for (let index = 0; index < resList.length; index += 1) {
          const item = resList[index];
          result.push({
            flowId: item.id,
            flowType: item.flowType,
            title: item.name,
            logoUrl: item.logo ? await getImageUrlById(item.logo) : "",
          });
        }
        setRenderAgentLoading(false)
        if (!cancelled) {
          setRenderAgentList(result);
        }
        return;
      }

      if (!recommendAgentList.length) {
        setRenderAgentList([]);
        return;
      }

      setRenderAgentLoading(true);
      const agentCards: Array<RecommendedAgentCard | null> = await Promise.all(
        recommendAgentList.map(async (item) => {
          try {
            if (item.flowType === 3) {
              const { data, error } =
                await mobileApiPortalAgentSquareAssistantDetailGet(
                  { assistant_id: item.flowId },
                  { hideToast: true },
                );

              if (error || !data) {
                return null;
              }

              const logoUrl = data.logo?.trim()
                ? await getImageUrlById(data.logo)
                : "";

              return {
                flowId: item.flowId,
                flowType: item.flowType,
                logoUrl: logoUrl || undefined,
                title: data.name?.trim() || `助手${item.flowId}`,
              } satisfies RecommendedAgentCard;
            }

            if (item.flowType === 2) {
              const { data, error } = await mobileApiPortalAgentSquareFlowDetailGet(
                { flow_id: item.flowId },
                { hideToast: true },
              );

              if (error || !data) {
                return null;
              }

              const logoUrl = data.logo?.trim()
                ? await getImageUrlById(data.logo)
                : "";

              return {
                flowId: item.flowId,
                flowType: item.flowType,
                logoUrl: logoUrl || undefined,
                title: data.name?.trim() || `工作流${item.flowId}`,
              } satisfies RecommendedAgentCard;
            }

            return null;
          } catch {
            return null;
          }
        }),
      );

      if (cancelled) {
        return;
      }

      setRenderAgentLoading(false);
      setRenderAgentList(
        agentCards.filter((item): item is RecommendedAgentCard => Boolean(item)),
      );
    };

    void loadRecommendedAgents();

    return () => {
      cancelled = true;
    };
  }, [aiPortalConfig?.recommendedAgentsSwitch, recommendAgentList]);

  useEffect(() => {
    const updateConversationHistoryList = async () => {
      if (historyDrawerRef.current) {
        await historyDrawerRef.current.refresh();
      }
    };

    const handleUpdateHistoryList = () => {
      void updateConversationHistoryList();
    };

    window.addEventListener("updateConversationHistoryList", handleUpdateHistoryList);
    return () => {
      window.removeEventListener("updateConversationHistoryList", handleUpdateHistoryList);
    };
  }, []);

  useEffect(() => {
    const resolveAvatar = async () => {
      // 首页空态头像走门户配置。
      const iconId = aiPortalConfig?.avatar || "";
      if (!iconId.trim()) {
        setConversationAvatarUrl("");
        return;
      }

      const nextUrl = await getImageUrlById(iconId);
      setConversationAvatarUrl(nextUrl || "");
    };

    void resolveAvatar();
  }, [aiPortalConfig?.avatar]);

  useEffect(() => {
    const resolveAvatar = async () => {
      // 对话中的助手头像以当前会话配置为准。
      const iconId = chat.activeConversation?.flowLogo || "";
      if (!iconId.trim()) {
        setAssistantAvatarUrl("");
        return;
      }

      const nextUrl = await getImageUrlById(iconId);
      setAssistantAvatarUrl(nextUrl || "");
    };

    void resolveAvatar();
  }, [chat.activeConversation?.flowLogo]);

  const isNearBottom = (container: HTMLDivElement, threshold = 48) =>
    container.scrollHeight - container.clientHeight - container.scrollTop <= threshold;

  const resetAutoScroll = () => {
    autoScrollToBottomRef.current = true;
  };

  // updateScrollToBottomVisibility: 根据当前滚动位置更新“滚到底部”按钮显示状态。
  const updateScrollToBottomVisibility = useCallback(
    (container?: HTMLDivElement | null) => {
      const target = container ?? messageListRef.current;
      if (!target) {
        setShowScrollToBottom(false);
        return;
      }
      setShowScrollToBottom(!isNearBottom(target));
    },
    [],
  );

  // scrollToBottom: 点击按钮后平滑滚动到底部，不改原有自动滚动逻辑。
  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    const container = messageListRef.current;
    if (!container) return;

    resetAutoScroll();
    if (typeof container.scrollTo === "function") {
      container.scrollTo({ top: container.scrollHeight, behavior });
    } else {
      container.scrollTop = container.scrollHeight;
    }

    requestAnimationFrame(() => {
      const latestContainer = messageListRef.current;
      if (!latestContainer) return;
      lastScrollTopRef.current = latestContainer.scrollTop;
      updateScrollToBottomVisibility(latestContainer);
    });
  }, [updateScrollToBottomVisibility]);

  useEffect(() => {
    const container = messageListRef.current;
    if (!container) return;
    if (!autoScrollToBottomRef.current) return;

    requestAnimationFrame(() => {
      container.scrollTop = container.scrollHeight;
    });
  }, [chat.historyLoading, chat.messages, chat.sending]);

  useEffect(() => {
    const isSendStarted = chat.sending && !prevSendingRef.current;
    prevSendingRef.current = chat.sending;
    if (!isSendStarted) return;

    const container = messageListRef.current;
    if (!container) return;

    resetAutoScroll();
    requestAnimationFrame(() => {
      container.scrollTop = container.scrollHeight;
      lastScrollTopRef.current = container.scrollTop;
    });
  }, [chat.sending]);

  useEffect(() => {
    resetAutoScroll();
    const container = messageListRef.current;
    if (!container) return;

    requestAnimationFrame(() => {
      container.scrollTop = container.scrollHeight;
      lastScrollTopRef.current = container.scrollTop;
    });
  }, [chat.activeConversationId]);

  useLayoutEffect(() => {
    const pendingRestore = restoreScrollAfterPrependRef.current;
    const container = messageListRef.current;
    if (!pendingRestore || !container || chat.historyLoadingMore) return;

    const containerRect = container.getBoundingClientRect();
    const anchorElement = container.querySelector<HTMLElement>(
      `[data-chat-message-id="${CSS.escape(pendingRestore.messageId)}"]`,
    );

    if (anchorElement) {
      const anchorRect = anchorElement.getBoundingClientRect();
      container.scrollTop +=
        anchorRect.top - containerRect.top - pendingRestore.topOffset;
    } else {
      container.scrollTop =
        pendingRestore.scrollTop +
        (container.scrollHeight - pendingRestore.scrollHeight);
    }

    lastScrollTopRef.current = container.scrollTop;
    restoreScrollAfterPrependRef.current = null;
  }, [chat.historyLoadingMore, chat.messages]);

  useEffect(() => {
    requestAnimationFrame(() => {
      updateScrollToBottomVisibility(messageListRef.current);
    });
  }, [
    chat.activeConversationId,
    chat.historyLoading,
    chat.historyLoadingMore,
    chat.messages,
    chat.sending,
    updateScrollToBottomVisibility,
  ]);

  const handleToggleCollect = async () => {
    if (collectSubmitting) return;

    setCollectSubmitting(true);
    try {
      await chat.toggleCollect();
    } finally {
      setCollectSubmitting(false);
    }
  };

  const handleShareMessage = (messageId: number | string | null | undefined) => {
    if (!chat.activeConversationId) return;

    const normalizedMessageId =
      typeof messageId === "number" ? messageId : Number(messageId);
    if (!Number.isFinite(normalizedMessageId)) return;

    // 从消息操作栏进入分享时，直接锁定当前消息为默认选中和滚动目标。
    setShareDefaultSelectedIds([normalizedMessageId]);
    setShareFocusMessageId(normalizedMessageId);
    setShareOpen(true);
  };

  const handleWorkspaceClick = useCallback(() => {
    try {
      chat.cacheCurrentConversation();
    } catch (error) {
      console.error("cacheCurrentConversation failed before workspace navigation", error);
    }

    const workspacePath = chat.activeConversationId
      ? `/app/workspace?conversationId=${encodeURIComponent(chat.activeConversationId)}`
      : "/app/workspace";

    navigate(workspacePath);
  }, [chat, navigate]);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-x-hidden bg-[linear-gradient(180deg,#F8FAFF_0%,#FFFFFF_48%,#F8FAFF_100%)]">
      <header className="shrink-0 px-4 pb-2 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        <div className="flex items-start">
          <div className="flex justify-start w-[60px]">
            <button
              aria-label="history"
              className="inline-flex size-10 items-center justify-center rounded-full text-foreground"
              onClick={() => setOpenDrawerVisible(true)}
              type="button"
            >
              <SvgIcon className="size-5" name="menu" />
            </button>
          </div>

          <div className="overflow-hidden px-2 text-center flex-1">
            <h1 className="truncate text-base font-semibold text-foreground">
              {isFreshConversation ? "AI应用门户" : chat.activeConversation?.title || "新对话"}
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              内容由 AI 生成，仅供参考
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 w-[60px]">
            {chat.activeConversation ? (
              <CollectButton
                className="inline-flex size-8 items-center justify-center"
                collected={Boolean(chat.activeConversation.isCollect)}
                disabled={collectSubmitting}
                onClick={handleToggleCollect}
                showLabel={false}
              />
            ) : null}
            <button
              aria-label="workspace"
              className="inline-flex size-10 items-center justify-center rounded-full text-foreground"
              onClick={handleWorkspaceClick}
              type="button"
            >
              <SvgIcon className="size-5" name="workspace" />
            </button>
          </div>
        </div>
      </header>

      {chat.initialLoading ? (
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <Loading className="!bg-transparent !backdrop-blur-0" loading />
        </div>
      ) : (
        <>
          <div
            className={cn(
              "my-3 min-h-0 flex-1 overflow-y-auto px-4",
              isFreshConversation ? "my-4" : "my-3",
            )}
            onScroll={(event) => {
              const container = event.currentTarget;
              const currentTop = container.scrollTop;
              const upwardDelta = lastScrollTopRef.current - currentTop;

              if (isNearBottom(container)) {
                resetAutoScroll();
              } else if (upwardDelta > 8) {
                autoScrollToBottomRef.current = false;
              }

              lastScrollTopRef.current = currentTop;
              updateScrollToBottomVisibility(container);

              if (
                currentTop <= 32 &&
                chat.historyHasMore &&
                !chat.historyLoading &&
                !chat.historyLoadingMore &&
                !chat.sending
              ) {
                // 以上一条仍在视口里的消息作为锚点，prepend 后把它维持在原位置，避免列表抖动。
                const containerTop = container.getBoundingClientRect().top;
                const messageElements = Array.from(
                  container.querySelectorAll<HTMLElement>("[data-chat-message-id]"),
                );
                const anchorElement =
                  messageElements.find((item) => {
                    const rect = item.getBoundingClientRect();
                    return rect.bottom > containerTop;
                  }) || messageElements[0];

                restoreScrollAfterPrependRef.current = {
                  messageId:
                    anchorElement?.dataset.chatMessageId || chat.messages[0]?.id || "",
                  topOffset: anchorElement
                    ? anchorElement.getBoundingClientRect().top - containerTop
                    : 0,
                  scrollHeight: container.scrollHeight,
                  scrollTop: currentTop,
                };
                void chat.loadOlderMessages();
              }
            }}
            ref={messageListRef}
          >
            {chat.historyLoading ? (
              <div className="flex h-full items-center justify-center">
                <Loading className="!bg-transparent !backdrop-blur-0" loading />
              </div>
            ) : chat.messages.length ? (
              <div className="flex flex-col gap-3">
                {chat.historyLoadingMore ? (
                  <div className="flex items-center justify-center py-2 text-xs text-text-secondary">
                    加载中...
                  </div>
                ) : null}
                {chat.messages.map((message) => (
                  <MessageRow
                    assistantAvatarUrl={assistantAvatarUrl}
                    key={message.id}
                    message={message}
                    onPreviewAttachment={(attachment) => {
                      setPreviewAttachment(attachment);
                    }}
                    onRegenerate={chat.regenerateMessage}
                    onReadAloudToggle={readAloud.toggleReadAloud}
                    onShare={handleShareMessage}
                    readAloudEnabled={readAloud.isSupported}
                    readAloudState={
                      readAloud.activeMessageId === message.id
                        ? readAloud.status
                        : "idle"
                    }
                    userFallback={userFallback}
                  />
                ))}
              </div>
            ) : (
              <div className="flex h-full flex-col items-center justify-start px-0 pb-8 pt-10 text-center">
                <div className="flex w-[106px] items-center justify-center">
                  {conversationAvatarUrl ? (
                    <img
                      alt="portal-avatar"
                      className="w-20 object-cover"
                      src={conversationAvatarUrl}
                    />
                  ) : null}
                </div>
                <h2 className="mt-3 text-[26px] font-[600]">{title}</h2>
                <h2 className="mb-3 mt-3 text-[18px] font-[400] text-text-regular">
                  {slogan}
                </h2>

                {/* 智能体推荐最多展示 4 个。 */}
                {(renderAgentLoading || renderAgentList.length > 0) ? (
                  <div className="relative my-6 mt-3 h-[102px] min-h-[102px] w-full">
                    {renderAgentLoading ? (
                      <div className="absolute left-0 top-0 grid h-full w-full grid-cols-4 gap-3">
                        {Array.from({ length: 4 }).map((_, index) => (
                          <div
                            className="flex h-full animate-pulse flex-col items-center rounded-xl border border-[#E1ECF8] bg-[linear-gradient(180deg,#EFF4FA_0%,#FFF_100%)] px-2 py-2"
                            key={`agent-skeleton-${index}`}
                          >
                            <div className="mb-3 size-8 rounded-full bg-[#DCE6F3]" />
                            <div className="h-4 w-full rounded-full bg-[#E4ECF7]" />
                            <div className="mt-2 h-4 w-3/4 rounded-full bg-[#EAF1F9]" />
                          </div>
                        ))}
                      </div>
                    ) : null}

                    {renderAgentList.length > 0 ? (
                      <div className="flex w-full justify-start gap-3">
                        {renderAgentList.map((agent) => (
                          <div
                            className={cn(
                              "flex w-[25%] flex-col items-center overflow-hidden rounded-xl border px-2 py-2 text-center transition active:scale-[0.98]",
                              "border-[#E1ECF8] bg-[linear-gradient(180deg,#EFF4FA_0%,#FFF_100%)]",
                            )}
                            key={`${agent.flowId}-${agent.flowType}`}
                            onClick={() => {
                              navigate(
                                getAgentConversationPath(agent.flowId, agent.flowType),
                              );
                            }}
                          >
                            <div
                              className={cn(
                                "relative mb-3 flex size-8 w-full items-center justify-center overflow-hidden",
                                agent.logoUrl && "justify-center",
                              )}
                            >
                              <div className="pointer-events-none absolute inset-0 opacity-60" />
                              <img
                                alt={agent.title}
                                className="relative z-10 size-8 rounded-full object-cover"
                                src={agent.logoUrl || DefaultAgentPng}
                              />
                            </div>
                            <div className="line-clamp-2 w-full text-center text-sm font-[500]">
                              {agent.title}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {/* 首页推荐问题只在空态展示。 */}
                {recommendedQuestions.length ? (
                  <div className="w-full text-left">
                    <div className="mb-3 text-sm font-[500] text-foreground">
                      你可以试试
                    </div>
                    <div className="space-y-2">
                      {recommendedQuestions.map((question, index) => (
                        <button
                          className={cn(
                            "flex shrink-0 items-center gap-3 rounded-lg border p-2 text-left transition-all",
                            index > 0 && "mt-2",
                          )}
                          key={`${question}-${index}`}
                          onClick={() => {
                            if (!chat.selectedModelId || chat.sending || chat.historyLoading) {
                              chat.setInputValue(question);
                              return;
                            }
                            chat.sendMessageWithText(question);
                          }}
                          type="button"
                        >
                          <span className="inline-flex items-center justify-center">
                            <SvgIcon className="size-4" name="recomment-question" />
                          </span>
                          <span className="line-clamp-1 text-sm text-foreground">
                            {question}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </div>



          <div className="shrink-0 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-2 relative">
            <ScrollToBottomButton
              ariaLabel={t("common.scrollToBottom")}
              className="left-1/2 top-[-32px]"
              onClick={() => {
                scrollToBottom("smooth");
              }}
              visible={showScrollToBottom}
            />
            <InputContainer
              addAttachmentFiles={chat.addAttachmentFiles}
              attachmentDrafts={chat.attachmentDrafts}
              canSend={chat.canSend}
              clearAttachmentDrafts={chat.clearAttachmentDrafts}
              deepThinkingEnabled={chat.deepThinkingEnabled}
              inputValue={chat.inputValue}
              knowledgeEnabled={chat.knowledgeEnabled}
              models={chat.models}
              placeholder={aiPortalConfig?.inputPlaceholder}
              removeAttachmentDraft={chat.removeAttachmentDraft}
              retryAttachmentDraft={chat.retryAttachmentDraft}
              searchEnabled={chat.searchEnabled}
              selectedModelId={chat.selectedModelId}
              sending={chat.sending}
              sendMessage={chat.sendMessage}
              setDeepThinkingEnabled={chat.setDeepThinkingEnabled}
              setInputValue={chat.setInputValue}
              setKnowledgeEnabled={chat.setKnowledgeEnabled}
              setSearchEnabled={chat.setSearchEnabled}
              setSelectedModelId={chat.setSelectedModelId}
              stopGenerating={chat.stopGenerating}
              uploadingAttachments={chat.uploadingAttachments}
            />
          </div>
        </>
      )}

      <PreviewAttachmentModal
        attachment={previewAttachment}
        onOpenChange={(open) => {
          if (!open) {
            setPreviewAttachment(null);
          }
        }}
        open={Boolean(previewAttachment)}
      />
      <ChatShare
        conversationId={chat.activeConversationId}
        conversationTitle={chat.activeConversation?.title}
        defaultSelectedIds={shareDefaultSelectedIds}
        flowId={chat.activeConversation?.flowId ?? 0}
        focusMessageId={shareFocusMessageId}
        onOpenChange={(open) => {
          setShareOpen(open);
          if (!open) {
            setShareDefaultSelectedIds([]);
            setShareFocusMessageId(null);
          }
        }}
        onSubmit={chat.createShare}
        open={shareOpen}
      />
      <History
        onNewConversation={chat.newConversation}
        onVisibilityChange={(nextVisible) => {
          setOpenDrawerVisible(nextVisible);
        }}
        ref={historyDrawerRef}
        visibility={openDrawerVisible}
      />
    </div>
  );
}
