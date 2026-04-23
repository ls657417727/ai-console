import { useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import SvgIcon from '@/components/common/svg-icon'
import { AppNumType, AppTypeToNum } from '../app'
import AppAvator from '../cardComponent/avatar'
import Chat from './Chat'
import { useMessageStore } from './messageStore'

type FlowChatParam = {
  tab?: string
  key: string
  value?: unknown
}

type FlowChatGroup = {
  params: FlowChatParam[]
}

type FlowChatNodeData = {
  tab?: { value: string }
  group_params: FlowChatGroup[]
}

type FlowChatNode = {
  id: string
  data: FlowChatNodeData
}

type FlowChatFlow = {
  id: string
  name: string
  nodes: FlowChatNode[]
  edges: unknown[]
  viewport: unknown
  logo?: string
  flow_type?: string
  data?: unknown
  [key: string]: unknown
}

type ChatPaneProps = {
  debug?: boolean
  autoRun?: boolean
  chatId: string
  flow: FlowChatFlow
  wsUrl?: string
  version?: string
}

type ChatPaneMessagePayload = {
  nodeId?: string
  msg?: string
  category?: string
  extra?: string
  files?: string[]
  source?: number
  message_id?: string
}

export default function ChatPane({
  debug = false,
  autoRun = false,
  chatId,
  flow,
  wsUrl = '',
  version,
}: ChatPaneProps) {
  const { changeChatId } = useMessageStore()
  console.log(version, 333)

  useEffect(() => {
    changeChatId(chatId)
  }, [chatId, changeChatId])

  const getMessage = (
    action: string,
    {
      nodeId,
      msg,
      category,
      extra,
      files,
      source,
      message_id,
    }: ChatPaneMessagePayload
  ): Record<string, unknown> => {
    if (action === 'refresh_flow') {
      // return getFlowApi(flow.id, 'v1').then(f => {
      const { data, ...other } = flow
      const { edges, nodes, viewport } = other
      return {
        action: 'init_data',
        chat_id: chatId.startsWith('test') ? undefined : chatId,
        flow_id: flow.id,
        data: {
          ...other,
          data: undefined,
          edges,
          nodes,
          viewport,
        },
      }
      // })
    }
    if (action === 'flowInfo') {
      return {
        flow_id: flow.id,
        chat_id: chatId.startsWith('test') ? undefined : chatId,
      }
    }
    if (action === 'getInputForm') {
      const node = flow.nodes.find((node) => node.id === nodeId)
      if (!node) return {}
      const tabValue = node.data.tab?.value
      if (tabValue === 'input') return {}
      let form: FlowChatParam | null = null
      node.data.group_params.some((group) =>
        group.params.some((param) => {
          if (param.tab === 'form') {
            form = param
            return true
          }
          return false
        })
      )
      return form ?? {}
    }
    if (action === 'input') {
      if (!nodeId) {
        return {
          action,
          chat_id: chatId.startsWith('test') ? undefined : chatId,
          flow_id: flow.id,
        }
      }
      const node = flow.nodes.find((node) => node.id === nodeId)
      if (!node) {
        return {
          action,
          chat_id: chatId.startsWith('test') ? undefined : chatId,
          flow_id: flow.id,
        }
      }
      const tab = node.data.tab?.value ?? 'input'
      let variable = ''
      node.data.group_params.some((group) =>
        group.params.some((param) => {
          if (param.tab === tab) {
            variable = param.key
            return true
          }
          return false
        })
      )
      return {
        action,
        flow_id: flow.id,
        chat_id: chatId.startsWith('test') ? undefined : chatId,
        data: {
          [nodeId]: {
            data: {
              [variable]: msg,
              dialog_files_content: files,
              file_path: files?.[0] ?? '',
            },
            message: msg,
            message_id,
            category,
            extra,
            source,
          },
        },
      }
    }

    return {
      action,
      chat_id: chatId.startsWith('test') ? undefined : chatId,
      flow_id: flow.id,
      // data: flow,
      data: { ...flow, data: undefined },

    }
  }

  const logo = useMemo(() => {
    const flowTypeKey =
      flow.flow_type && flow.flow_type in AppTypeToNum
        ? (flow.flow_type as keyof typeof AppTypeToNum)
        : null
    const flowType = flowTypeKey ? AppTypeToNum[flowTypeKey] : AppNumType.FLOW
    return (
      <AppAvator
        id={flow.name}
        url={flow.logo}
        flowType={flowType}
        className=''
      ></AppAvator>
    )
  }, [flow])

  return (
    <div className='relative flex h-full min-h-0 flex-col bg-transparent'>
      <div className='relative min-h-0 flex-1 overflow-hidden'>
        <Chat
          debug={debug}
          autoRun={autoRun}
          useName=''
          guideWord=''
          logo={logo}
          clear
          wsUrl={wsUrl}
          onBeforSend={getMessage}
          version={version}
        ></Chat>
      </div>
    </div>
  )
}
