export const getAgentConversationPath = (
  flowId: number,
  flowType?: number,
  conversationId?: string | null,
) => {
  const searchParams = new URLSearchParams({
    flow_id: String(flowId),
  });

  if (typeof flowType === "number" && Number.isFinite(flowType)) {
    searchParams.set("flow_type", String(flowType));
  }

  if (typeof conversationId === "string" && conversationId.trim()) {
    searchParams.set("conversationId", conversationId.trim());
  }

  return `/app/agent/conversation?${searchParams.toString()}`;
};


export const tryExtractHistoryContent = (value: string): string => {
  const raw = typeof value === 'string' ? value : ''
  const trimmed = raw.trim()
  if (!trimmed) return ''
  if (!(trimmed.startsWith('{') || trimmed.startsWith('['))) return raw

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>
    if (typeof parsed.input === 'string') return parsed.input
    if (typeof parsed.msg === 'string') return parsed.msg
    if (typeof parsed.content === 'string') return parsed.content
    if (typeof parsed.output === 'string') return parsed.output
  } catch {
    return raw
  }

  return raw
}
