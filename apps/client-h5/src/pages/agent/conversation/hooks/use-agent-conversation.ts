import { useEffect, useMemo, useState } from "react";
import { getApiBasePath } from "@/lib/base-url";
import { useAuth } from "@/context/auth-provider";
import { getAgentAssistantConversationSnapshot } from "../cache";
import {
  mobileApiPortalAgentSquareAssistantDetailGet,
  mobileApiPortalAgentSquareFlowDetailGet,
} from "@/servers";
import type {
  PortalAssistantDetailVO,
  PortalFlowDetailVO,
} from "@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas";
import type { FlowChatFlow } from "../chat/hooks/useFlowChat";

const assistantDetailDataCache = new Map<number, PortalAssistantDetailVO>();
const assistantDetailPendingCache = new Map<
  number,
  Promise<PortalAssistantDetailVO | null>
>();
const flowDetailDataCache = new Map<number, PortalFlowDetailVO>();
const flowDetailPendingCache = new Map<number, Promise<PortalFlowDetailVO | null>>();

export type UseAgentConversationParams = {
  flowId: number;
  flowType: number;
  conversationId?: string | null;
};

export type UseAgentConversationResult = {
  loading: boolean;
  error: string | null;
  flowId: number;
  flowType: number;
  conversationId?: string;
  assistantInfo: PortalAssistantDetailVO | null;
  flowInfo: PortalFlowDetailVO | null;
  flowChatData: FlowChatFlow | null;
  assistantWsUrl: string;
  flowWsUrl: string;
  guideQuestions: string[];
  guideWord: string;
};

const buildWsHost = () => {
  const host = window.location.host;
  const basePath = getApiBasePath();
  if (!basePath) return host;
  if (host.endsWith(basePath)) return host;
  return `${host}${basePath}`;
};

const toStringArray = (value: unknown): string[] => {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter((item) => Boolean(item));
};

const toFlowChatData = (flowInfo: PortalFlowDetailVO | null): FlowChatFlow | null => {
  if (!flowInfo) return null;
  const flowData = (flowInfo.data || {}) as {
    nodes?: unknown[];
    edges?: unknown[];
    viewport?: unknown;
  };
  return {
    id: String(flowInfo.id),
    name: flowInfo.name,
    nodes: (flowData.nodes || []) as FlowChatFlow["nodes"],
    edges: (flowData.edges || []) as unknown[],
    viewport: flowData.viewport || { x: 0, y: 0, zoom: 1 },
    logo: flowInfo.logo,
    data: flowInfo.data,
  };
};

const fetchAssistantDetail = async (flowId: number) => {
  const pending = assistantDetailPendingCache.get(flowId);
  if (pending) {
    return pending;
  }

  const request = (async () => {
    const { data, error } = await mobileApiPortalAgentSquareAssistantDetailGet(
      { assistant_id: flowId },
      { hideToast: true },
    );

    if (error || !data) {
      return null;
    }

    assistantDetailDataCache.set(flowId, data);
    return data;
  })();

  assistantDetailPendingCache.set(flowId, request);
  try {
    return await request;
  } finally {
    assistantDetailPendingCache.delete(flowId);
  }
};

const fetchFlowDetail = async (flowId: number) => {
  const pending = flowDetailPendingCache.get(flowId);
  if (pending) {
    return pending;
  }

  const request = (async () => {
    const { data, error } = await mobileApiPortalAgentSquareFlowDetailGet(
      { flow_id: flowId },
      { hideToast: true },
    );

    if (error || !data) {
      return null;
    }

    flowDetailDataCache.set(flowId, data);
    return data;
  })();

  flowDetailPendingCache.set(flowId, request);
  try {
    return await request;
  } finally {
    flowDetailPendingCache.delete(flowId);
  }
};

export const useAgentConversation = ({
  flowId,
  flowType,
  conversationId,
}: UseAgentConversationParams): UseAgentConversationResult => {
  const { userInfo } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [assistantInfo, setAssistantInfo] =
    useState<PortalAssistantDetailVO | null>(null);
  const [flowInfo, setFlowInfo] = useState<PortalFlowDetailVO | null>(null);

  useEffect(() => {
    if (!flowId || !flowType) {
      setError("Missing required parameters");
      setLoading(false);
      return;
    }

    let cancelled = false;
    const cachedAssistantSnapshot =
      flowType === 3 && conversationId
        ? getAgentAssistantConversationSnapshot(conversationId)
        : null;
    const cachedAssistantInfo =
      cachedAssistantSnapshot && cachedAssistantSnapshot.flowId === flowId
        ? cachedAssistantSnapshot.assistantInfo
        : flowType === 3
          ? assistantDetailDataCache.get(flowId) || null
          : null;
    const cachedFlowInfo =
      flowType === 2 ? flowDetailDataCache.get(flowId) || null : null;

    if (cachedAssistantInfo) {
      setAssistantInfo(cachedAssistantInfo);
      setFlowInfo(null);
      setError(null);
      setLoading(false);
    }

    if (cachedFlowInfo) {
      setFlowInfo(cachedFlowInfo);
      setAssistantInfo(null);
      setError(null);
      setLoading(false);
    }
    const run = async () => {
      if (!cachedAssistantInfo && !cachedFlowInfo) {
        setLoading(true);
        setError(null);
      }

      if (flowType === 3) {
        const data = await fetchAssistantDetail(flowId);
        if (cancelled) return;

        if (!data) {
          if (!cachedAssistantInfo) {
            setAssistantInfo(null);
            setFlowInfo(null);
            setError("Failed to load assistant details");
          } else {
            // 命中缓存时仍然会后台刷新；如果刷新失败，继续保留当前缓存内容。
            setError(null);
          }
        } else {
          setAssistantInfo(data);
          setFlowInfo(null);
          setError(null);
        }
        setLoading(false);
        return;
      }

      if (flowType === 2) {
        const data = await fetchFlowDetail(flowId);

        if (cancelled) return;

        if (!data) {
          if (!cachedFlowInfo) {
            setAssistantInfo(null);
            setFlowInfo(null);
            setError("Failed to load workflow details");
          } else {
            // 命中缓存时仍然会后台刷新；如果刷新失败，继续保留当前缓存内容。
            setError(null);
          }
        } else {
          setFlowInfo(data);
          setAssistantInfo(null);
          setError(null);
        }
        setLoading(false);
        return;
      }

      setAssistantInfo(null);
      setFlowInfo(null);
      setError("Unsupported chat type");
      setLoading(false);
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [flowId, flowType]);

  const flowChatData = useMemo(() => toFlowChatData(flowInfo), [flowInfo]);
  const guideQuestions = useMemo(
    () => toStringArray(assistantInfo?.guideQuestion),
    [assistantInfo?.guideQuestion],
  );
  const guideWord = assistantInfo?.guideWord || "";

  const assistantWsUrl = useMemo(() => {
    if (flowType !== 3 || !flowId || !userInfo?.id) return "";
    const host = buildWsHost();
    return `${host}/atai-agent-platform/mobile-api/portal/v1/chat/chat/${flowId}?user_id=${userInfo.id}&work_type=assistant`;
  }, [flowId, flowType, userInfo?.id]);

  const flowWsUrl = useMemo(() => {
    if (flowType !== 2 || !flowId || !userInfo?.id) return "";
    const host = buildWsHost();
    return `${host}/atai-agent-platform/mobile-api/portal/v1/chat/chat/${flowId}?user_id=${userInfo.id}&work_type=workflow`;
  }, [flowId, flowType, userInfo?.id]);

  return {
    loading,
    error,
    flowId,
    flowType,
    conversationId:
      typeof conversationId === "string" && conversationId.trim()
        ? conversationId.trim()
        : undefined,
    assistantInfo,
    flowInfo,
    flowChatData,
    assistantWsUrl,
    flowWsUrl,
    guideQuestions,
    guideWord,
  };
};
