import {
  assistantInfoGet,
  type AssistantInfo,
  type ModelToolsVO,
} from '@/servers'
import { create } from 'zustand'
import {
  type AssistantDatabaseItem,
  type AssistantDatabaseResourceType,
} from './assistant-database'
import {
  defaultInteractionConfig,
  normalizeInteractionConfig,
  type AssistantInteractionConfigState as InteractionConfigState,
} from './interaction-config'

export type AssistantTagItem = { id: number; name: string }

export type AssistantKnowledgeItem = { id: number; name: string }

export type AssistantToolItem = {
  id: number | string
  name: string
  tool_key?: string
}

export type { AssistantInteractionConfigState } from './interaction-config'
export type {
  AssistantDatabaseItem,
  AssistantDatabaseResourceType,
} from './assistant-database'

export type AssistantEditState = {
  id: number
  name: string
  description: string
  logo: string
  prompt: string
  guideWord: string
  guideQuestion: string[]
  modelId?: number | string
  modelName?: string
  temperature: number
  maxToken: number
  status: number
  toolList: AssistantToolItem[]
  tags: AssistantTagItem[]
  knowledgeList: AssistantKnowledgeItem[]
  databaseList: AssistantDatabaseItem[]
  interactionConfig: InteractionConfigState
}

type AssistantStoreState = {
  changed: boolean
  assistantState: AssistantEditState
}

type AssistantStoreActions = {
  dispatchAssistant: (
    action: string,
    payload: Partial<AssistantEditState>
  ) => void
  loadAssistantState: (
    assistantId: number,
    spaceId: number
  ) => Promise<AssistantInfo>
  saveAfter: () => void
  changeStatus: (status: number) => void
  setTags: (tags: AssistantTagItem[]) => void
  destroy: () => void
}

const normalizeTags = (tags?: unknown[]): AssistantTagItem[] => {
  if (!Array.isArray(tags)) return []
  return tags
    .map((item) => {
      if (!item) return null
      if (typeof item === 'string') return null
      if (typeof item === 'object') {
        const data = item as { id?: number; name?: string; tagName?: string }
        if (typeof data.id !== 'number') return null
        return { id: data.id, name: data.name ?? data.tagName ?? '' }
      }
      return null
    })
    .filter((item): item is AssistantTagItem => !!item && !!item.name)
}

const normalizeTools = (
  toolList?: ModelToolsVO[] | unknown[]
): AssistantToolItem[] => {
  if (!Array.isArray(toolList)) return []
  return toolList
    .map((item): AssistantToolItem | null => {
      if (!item || typeof item !== 'object') return null
      const data = item as {
        id?: number | string
        name?: string
        tool_key?: string
      }
      const resolvedId = data.id
      if (resolvedId === undefined || resolvedId === null || resolvedId === '')
        return null
      const base: AssistantToolItem = { id: resolvedId, name: data.name ?? '' }
      return data.tool_key ? { ...base, tool_key: data.tool_key } : base
    })
    .filter((item): item is AssistantToolItem => !!item && !!item.name)
}

const normalizeKnowledgeList = (
  knowledgeList?: unknown[]
): AssistantKnowledgeItem[] => {
  if (!Array.isArray(knowledgeList)) return []
  return knowledgeList
    .map((item) => {
      if (!item || typeof item !== 'object') return null
      const data = item as { id?: number; name?: string }
      if (typeof data.id !== 'number') return null
      return { id: data.id, name: data.name ?? String(data.id) }
    })
    .filter((item): item is AssistantKnowledgeItem => !!item)
}

const normalizeDatabaseList = (
  databaseList?: unknown[]
): AssistantDatabaseItem[] => {
  if (!Array.isArray(databaseList)) return []
  return databaseList
    .map((item) => {
      if (typeof item === 'number') {
        return {
          id: item,
          name: String(item),
          resourceType: 'table',
        } as AssistantDatabaseItem
      }
      if (!item || typeof item !== 'object') return null
      const data = item as {
        id?: number
        db_id?: number
        table_id?: number
        view_id?: number
        dbId?: number
        externalDbId?: number
        dbTableId?: number
        dbViewId?: number
        dbResourceType?: string
        name?: string
        table_name?: string
        db_name?: string
        viewName?: string
        sourceViewName?: string
        sourceTableName?: string
        description?: string
        table_description?: string
        view_description?: string
        sourceTableComment?: string
        sourceViewComment?: string
      }
      const resolvedResourceType = (() => {
        const rawResourceType = data.dbResourceType?.trim().toLowerCase()
        if (rawResourceType === 'view') return 'view'
        if (rawResourceType === 'table') return 'table'
        if (
          typeof data.dbViewId === 'number' ||
          typeof data.view_id === 'number' ||
          typeof data.externalDbId === 'number' ||
          !!data.viewName ||
          !!data.sourceViewName
        ) {
          return 'view'
        }
        return 'table'
      })() satisfies AssistantDatabaseResourceType
      const resolvedId =
        typeof data.dbViewId === 'number'
          ? data.dbViewId
          : typeof data.dbTableId === 'number'
            ? data.dbTableId
            : typeof data.id === 'number'
              ? data.id
              : typeof data.view_id === 'number'
                ? data.view_id
                : typeof data.table_id === 'number'
                  ? data.table_id
                  : typeof data.db_id === 'number'
                    ? data.db_id
                    : undefined
      if (typeof resolvedId !== 'number') return null
      const resolvedDbId =
        typeof data.dbId === 'number'
          ? data.dbId
          : typeof data.externalDbId === 'number'
            ? data.externalDbId
            : typeof data.db_id === 'number'
              ? data.db_id
              : undefined
      const normalized: AssistantDatabaseItem = {
        id: resolvedId,
        name:
          data.name ??
          data.table_name ??
          data.viewName ??
          data.sourceViewName ??
          data.sourceTableName ??
          data.db_name ??
          String(resolvedId),
        resourceType: resolvedResourceType,
      }
      if (
        data.description ||
        data.table_description ||
        data.view_description ||
        data.sourceTableComment ||
        data.sourceViewComment
      ) {
        normalized.description =
          data.description ||
          data.table_description ||
          data.view_description ||
          data.sourceTableComment ||
          data.sourceViewComment
      }
      if (typeof resolvedDbId === 'number') {
        normalized.dbId = resolvedDbId
      }
      return normalized
    })
    .filter((item): item is AssistantDatabaseItem => !!item)
}

const normalizeGuideQuestion = (value?: string[]) => {
  if (!Array.isArray(value)) return ['']
  const list = value.filter(
    (item) => typeof item === 'string' && item.trim().length > 0
  )
  return [...list, '']
}

const parseModelId = (value?: unknown) => {
  if (typeof value === 'number') return value
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return undefined
    const parsed = Number(trimmed)
    return Number.isNaN(parsed) ? undefined : parsed
  }
  return undefined
}

const createDefaultAssistantState = (): AssistantEditState => ({
  id: 0,
  name: '',
  description: '',
  logo: '',
  prompt: '',
  guideWord: '',
  guideQuestion: [''],
  modelId: undefined,
  modelName: undefined,
  temperature: 0.5,
  maxToken: 32000,
  status: 1,
  toolList: [],
  tags: [],
  knowledgeList: [],
  databaseList: [],
  interactionConfig: { ...defaultInteractionConfig },
})

export const useAssistantStore = create<
  AssistantStoreState & AssistantStoreActions
>((set) => ({
  changed: false,
  assistantState: createDefaultAssistantState(),
  dispatchAssistant: (_action, payload) =>
    set((state) => ({
      changed: true,
      assistantState: {
        ...state.assistantState,
        ...payload,
      },
    })),
  loadAssistantState: async (assistantId, spaceId) => {
    const { data, error } = await assistantInfoGet({
      assistant_id: assistantId,
      space_id: spaceId,
    })
    if (error || !data) {
      set({
        assistantState: createDefaultAssistantState(),
        changed: false,
      })
      throw error ?? new Error('assistant data is empty')
    }
    const dataWithModelId = data as AssistantInfo
    const rawModel = data.modelId
    const resolvedModelId = parseModelId(dataWithModelId.modelId ?? rawModel)
    const resolvedModelName =
      typeof rawModel === 'string' ? rawModel : undefined
    const nextState: AssistantEditState = {
      id: data.id ?? assistantId,
      name: data.name ?? '',
      description: data.description ?? '',
      logo: data.logo ?? '',
      prompt: data.prompt ?? '',
      guideWord: data.guideWord ?? '',
      guideQuestion: normalizeGuideQuestion(
        data.guideQuestion as string[] | undefined
      ),
      modelId: resolvedModelId ?? undefined,
      modelName: resolvedModelName,
      temperature: data.temperature ?? 0.5,
      maxToken: data.maxToken ?? 32000,
      status: data.status ?? 1,
      toolList: normalizeTools(data.toolList as ModelToolsVO[] | undefined),
      tags: normalizeTags(data.tags as unknown[] | undefined),
      knowledgeList: normalizeKnowledgeList(
        data.knowledgeList as unknown[] | undefined
      ),
      databaseList: normalizeDatabaseList(
        data.databaseList as unknown[] | undefined
      ),
      interactionConfig: normalizeInteractionConfig(data.interactionConfig),
    }
    set({
      assistantState: nextState,
      changed: false,
    })
    return data
  },
  saveAfter: () => set({ changed: false }),
  changeStatus: (status) =>
    set((state) => ({
      assistantState: {
        ...state.assistantState,
        status,
      },
    })),
  setTags: (tags) =>
    set((state) => ({
      assistantState: {
        ...state.assistantState,
        tags,
      },
    })),
  destroy: () =>
    set({ assistantState: createDefaultAssistantState(), changed: false }),
}))
