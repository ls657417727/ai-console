import type { ChatChartPayload } from '@/components/chat-chart'

export type ChatMessageFile = {
  path?: string
  name?: string
  data?: string
  type?: string
  data_type?: string
  file_name?: string
}

export type ChatMessageReceiver = {
  user_name?: string
  [key: string]: unknown
} | null

export type ChatMessagePayload = {
  msg?: string
  options?: Array<{ id: string | number; label: string }>
  key?: string
  node_id?: string
  name?: string
  input_msg?: string
  hisValue?: string
  guide_word?: string
  guide_question?: string[]
  input_schema?: InputFormSchema
  input_data?: Record<string, unknown>
  log_data?: unknown
  reason?: string
  reasoning_content?: string
  unique_id?: string
  output_key?: string
  [key: string]: unknown
}

export type ChatMessageType = {
  message: string | ChatMessagePayload
  template?: string
  isSend?: boolean
  thought?: string
  category: string
  files?: ChatMessageFile[] | string
  chatKey?: string
  end: boolean
  id?: number | string
  message_id?: string | number | null
  source?: number
  noAccess?: boolean
  user_name?: string
  at?: string
  sender?: string
  receiver?: ChatMessageReceiver
  liked?: boolean | number
  extra?: string | Record<string, unknown>
  create_time?: string
  update_time?: string
  reasoning_log?: string
  flow_id?: string
  chat_id?: string | null
  is_bot?: boolean
  user_id?: number
  node_id?: string
  his?: boolean
  chart?: ChatChartPayload | null
}

export type InputFormOption = {
  id?: string | number
  text: string
  label?: string
  value?: string
}

export type InputFormItem = {
  id?: string | number
  key: string
  type: string
  value: string
  required?: boolean
  multiple?: boolean
  options?: InputFormOption[]
  file_type?: string
}

export type InputFormSchema = {
  tab?: string
  value: InputFormItem[]
  [key: string]: unknown
}
