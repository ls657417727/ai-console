import { useCallback, useEffect, useRef, useState } from "react";

export type MessageReadAloudStatus = "idle" | "speaking" | "paused";

const getSpeechSynthesis = () => {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return null;
  }

  return window.speechSynthesis;
};

export function useMessageReadAloud() {
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const [activeMessageId, setActiveMessageId] = useState<string | null>(null);
  const [status, setStatus] = useState<MessageReadAloudStatus>("idle");

  const isSupported = Boolean(getSpeechSynthesis());

  const resetState = useCallback(() => {
    utteranceRef.current = null;
    setActiveMessageId(null);
    setStatus("idle");
  }, []);

  const stopReadAloud = useCallback(() => {
    const speechSynthesis = getSpeechSynthesis();
    if (speechSynthesis) {
      speechSynthesis.cancel();
    }
    resetState();
  }, [resetState]);

  const startReadAloud = useCallback(
    (messageId: string, text: string) => {
      const speechSynthesis = getSpeechSynthesis();
      const normalizedText = text.trim();

      if (!speechSynthesis || !normalizedText) {
        stopReadAloud();
        return;
      }

      speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(normalizedText);

      utterance.onend = () => {
        if (utteranceRef.current !== utterance) {
          return;
        }

        setActiveMessageId((currentMessageId) => {
          if (currentMessageId === messageId) {
            setStatus("idle");
            return null;
          }

          return currentMessageId;
        });
        utteranceRef.current = null;
      };

      utterance.onerror = () => {
        if (utteranceRef.current !== utterance) {
          return;
        }

        setActiveMessageId((currentMessageId) => {
          if (currentMessageId === messageId) {
            setStatus("idle");
            return null;
          }

          return currentMessageId;
        });
        utteranceRef.current = null;
      };

      utteranceRef.current = utterance;
      setActiveMessageId(messageId);
      setStatus("speaking");
      speechSynthesis.speak(utterance);
    },
    [stopReadAloud],
  );

  const toggleReadAloud = useCallback(
    (messageId: string, text: string) => {
      const speechSynthesis = getSpeechSynthesis();
      if (!speechSynthesis) {
        return;
      }

      if (activeMessageId === messageId) {
        if (status === "speaking") {
          speechSynthesis.pause();
          setStatus("paused");
          return;
        }

        if (status === "paused") {
          startReadAloud(messageId, text);
          return;
        }
      }

      startReadAloud(messageId, text);
    },
    [activeMessageId, startReadAloud, status],
  );

  useEffect(() => {
    return () => {
      const speechSynthesis = getSpeechSynthesis();
      if (speechSynthesis) {
        speechSynthesis.cancel();
      }
      utteranceRef.current = null;
    };
  }, []);

  return {
    activeMessageId,
    isSupported,
    status,
    stopReadAloud,
    toggleReadAloud,
  };
}
