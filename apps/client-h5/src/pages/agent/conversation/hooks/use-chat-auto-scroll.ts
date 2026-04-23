import { useEffect, useRef, type UIEvent } from "react";

type UseChatAutoScrollOptions = {
  messageDeps: unknown[];
  resetDep: unknown;
  isGenerating: boolean;
};

export function useChatAutoScroll({
  messageDeps,
  resetDep,
  isGenerating,
}: UseChatAutoScrollOptions) {
  const messageListRef = useRef<HTMLDivElement | null>(null);
  const autoScrollToBottomRef = useRef(true);
  const prevSendingRef = useRef(false);
  const lastScrollTopRef = useRef(0);

  const isNearBottom = (container: HTMLDivElement, threshold = 48) =>
    container.scrollHeight - container.clientHeight - container.scrollTop <= threshold;

  const resetAutoScroll = () => {
    autoScrollToBottomRef.current = true;
  };

  useEffect(() => {
    const container = messageListRef.current;
    if (!container) return;
    if (!autoScrollToBottomRef.current) return;

    requestAnimationFrame(() => {
      container.scrollTop = container.scrollHeight;
    });
  }, [...messageDeps]);

  useEffect(() => {
    const isSendStarted = isGenerating && !prevSendingRef.current;
    prevSendingRef.current = isGenerating;
    if (!isSendStarted) return;

    const container = messageListRef.current;
    if (!container) return;

    resetAutoScroll();
    requestAnimationFrame(() => {
      container.scrollTop = container.scrollHeight;
      lastScrollTopRef.current = container.scrollTop;
    });
  }, [isGenerating]);

  useEffect(() => {
    resetAutoScroll();
    const container = messageListRef.current;
    if (!container) return;

    requestAnimationFrame(() => {
      container.scrollTop = container.scrollHeight;
      lastScrollTopRef.current = container.scrollTop;
    });
  }, [resetDep]);

  return {
    messageListRef,
    handleScroll: (event: UIEvent<HTMLDivElement>) => {
      const container = event.currentTarget;
      const currentTop = container.scrollTop;
      const upwardDelta = lastScrollTopRef.current - currentTop;

      if (isNearBottom(container)) {
        resetAutoScroll();
      } else if (upwardDelta > 8) {
        autoScrollToBottomRef.current = false;
      }

      lastScrollTopRef.current = currentTop;
    },
  };
}
