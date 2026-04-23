export type AssistantDatabaseResourceType = 'table' | 'view'

export type AssistantDatabaseItem = {
  id: number
  name: string
  dbId?: number
  description?: string
  resourceType: AssistantDatabaseResourceType
}

export type AssistantDatabasePayloadItem =
  | {
      dbResourceType: 'table'
      dbTableId: number
    }
  | {
      dbResourceType: 'view'
      dbViewId: number
    }

export const createAssistantDatabaseKey = (
  item: Pick<AssistantDatabaseItem, 'id' | 'resourceType'>
) => `${item.resourceType}:${item.id}`

export const toAssistantDatabasePayload = (
  databaseList: AssistantDatabaseItem[]
): AssistantDatabasePayloadItem[] => {
  const seen = new Set<string>()

  return databaseList.reduce<AssistantDatabasePayloadItem[]>((acc, item) => {
    if (!Number.isFinite(item.id)) return acc

    const key = createAssistantDatabaseKey(item)
    if (seen.has(key)) return acc
    seen.add(key)

    if (item.resourceType === 'view') {
      acc.push({
        dbResourceType: 'view',
        dbViewId: item.id,
      })
      return acc
    }

    acc.push({
      dbResourceType: 'table',
      dbTableId: item.id,
    })
    return acc
  }, [])
}
