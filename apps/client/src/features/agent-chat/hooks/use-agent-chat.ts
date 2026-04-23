import { useEffect, useMemo, useState } from 'react'
import appConfig from '@/config/app'
import {
  portalAgentSquareAssistantDetailGet,
  portalAgentSquareFlowDetailGet,
  type VersionVO,
} from '@/servers'
import type { PortalAssistantDetailVO } from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import { getApiBasePath } from '@/lib/base-ur'
import { useAuth } from '@/context/auth-provider'
import type { FlowChatFlow } from '../chat/hooks/useFlowChat'

export type UseWorkspaceChatParams = {
  flowId: number
  flowType: number
  dialogId?: string
}

export type UseWorkspaceChatResult = {
  loading: boolean
  error: string | null
  flowId: number
  flowType: number
  dialogId?: string
  assistantInfo: PortalAssistantDetailVO | null
  flowInfo: VersionVO | null
  flowChatData: FlowChatFlow | null
  assistantWsUrl: string
  flowWsUrl: string
  guideQuestions: string[]
  guideWord: string
}

const buildWsHost = () => {
  const host = /* appConfig.websocketHost || */ window.location.host
  const basePath = getApiBasePath()
  if (!basePath) return host
  if (host.endsWith(basePath)) return host
  return `${host}${basePath}`
}

const toStringArray = (value: unknown): string[] => {
  if (!Array.isArray(value)) return []
  return value
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter((item) => Boolean(item))
}

const toFlowChatData = (flowInfo: VersionVO | null): FlowChatFlow | null => {
  if (!flowInfo) return null
  const flowData = (flowInfo.data || {}) as {
    nodes?: unknown[]
    edges?: unknown[]
    viewport?: unknown
  }
  return {
    id: String(flowInfo.id),
    name: flowInfo.name,
    nodes: (flowData.nodes || []) as FlowChatFlow['nodes'],
    edges: (flowData.edges || []) as unknown[],
    viewport: flowData.viewport || { x: 0, y: 0, zoom: 1 },
    logo: flowInfo.logo,
    data: flowInfo.data,
  }
}

export const useAgentChat = ({
  flowId,
  flowType,
  dialogId,
}: UseWorkspaceChatParams): UseWorkspaceChatResult => {
  const { userInfo } = useAuth()
  const requestKey = `${flowType}-${flowId}`
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [loadedRequestKey, setLoadedRequestKey] = useState('')
  const [assistantInfo, setAssistantInfo] =
    useState<PortalAssistantDetailVO | null>(null)
  const [flowInfo, setFlowInfo] = useState<VersionVO | null>(null)

  useEffect(() => {
    if (!flowId || !flowType) {
      setError('Missing required parameters')
      setLoading(false)
      setLoadedRequestKey(requestKey)
      return
    }

    let canceled = false

    const run = async () => {
      setLoading(true)
      setError(null)
      setLoadedRequestKey('')

      if (flowType === 3) {
        const { data, error: requestError } =
          await portalAgentSquareAssistantDetailGet({ assistant_id: flowId })
        if (canceled) return
        if (requestError || !data) {
          setAssistantInfo(null)
          setFlowInfo(null)
          setError('Failed to load assistant details')
        } else {
          setAssistantInfo(data)
          setFlowInfo(null)
        }
        setLoading(false)
        setLoadedRequestKey(requestKey)
        return
      }

      if (flowType === 2) {
        const { data, error: requestError } =
          await portalAgentSquareFlowDetailGet({ flow_id: flowId })
        if (canceled) return
        if (requestError || !data) {
          setAssistantInfo(null)
          setFlowInfo(null)
          setError('Failed to load workflow details')
        } else {
          setFlowInfo(data)
          setAssistantInfo(null)
        }
        setLoading(false)
        setLoadedRequestKey(requestKey)
        return
      }

      setAssistantInfo(null)
      setFlowInfo(null)
      setError('Unsupported chat type')
      setLoading(false)
      setLoadedRequestKey(requestKey)
    }

    void run()
    return () => {
      canceled = true
    }
  }, [flowId, flowType, requestKey])

  const flowChatData = useMemo(() => toFlowChatData(flowInfo), [flowInfo])
  const guideQuestions = useMemo(
    () => toStringArray(assistantInfo?.guideQuestion),
    [assistantInfo?.guideQuestion]
  )
  const guideWord = assistantInfo?.guideWord || ''

  const assistantWsUrl = useMemo(() => {
    if (flowType !== 3 || !flowId || !userInfo?.id) return ''
    const host = buildWsHost()
    return `${host}/atai-agent-platform/api/portal/v1/assistant/chat/${flowId}?user_id=${userInfo.id}`
  }, [flowId, flowType, userInfo?.id])

  const flowWsUrl = useMemo(() => {
    if (flowType !== 2 || !flowId || !userInfo?.id) return ''
    const host = buildWsHost()
    return `${host}/atai-agent-platform/api/portal/v1/workflow/chat/${flowId}?user_id=${userInfo.id}`
  }, [flowId, flowType, userInfo?.id])
  const isCurrentRequestLoaded = loadedRequestKey === requestKey

  return {
    loading: loading || !isCurrentRequestLoaded,
    error: isCurrentRequestLoaded ? error : null,
    flowId,
    flowType,
    dialogId,
    assistantInfo: isCurrentRequestLoaded ? assistantInfo : null,
    flowInfo: isCurrentRequestLoaded ? flowInfo : null,
    flowChatData: isCurrentRequestLoaded ? flowChatData : null,
    assistantWsUrl,
    flowWsUrl,
    guideQuestions,
    guideWord,
  }
}
