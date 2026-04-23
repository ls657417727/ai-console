import { describe, expect, it } from 'vitest'
import {
  createAssistantDatabaseKey,
  toAssistantDatabasePayload,
  type AssistantDatabaseItem,
} from './assistant-database'

describe('toAssistantDatabasePayload', () => {
  it('将本地表资源转换为后端要求的 databaseList 结构', () => {
    const databaseList: AssistantDatabaseItem[] = [
      {
        id: 10,
        name: 'user_profile',
        resourceType: 'table',
        dbId: 1,
      },
    ]

    expect(toAssistantDatabasePayload(databaseList)).toEqual([
      {
        dbResourceType: 'table',
        dbTableId: 10,
      },
    ])
  })

  it('将外部数据库视图转换为后端要求的 databaseList 结构', () => {
    const databaseList: AssistantDatabaseItem[] = [
      {
        id: 31,
        name: 'vw_user_profile',
        resourceType: 'view',
        dbId: 2,
      },
    ]

    expect(toAssistantDatabasePayload(databaseList)).toEqual([
      {
        dbResourceType: 'view',
        dbViewId: 31,
      },
    ])
  })

  it('按资源类型和 id 去重，避免表和视图互相覆盖', () => {
    const databaseList: AssistantDatabaseItem[] = [
      {
        id: 10,
        name: 'user_profile',
        resourceType: 'table',
      },
      {
        id: 10,
        name: 'user_profile',
        resourceType: 'table',
      },
      {
        id: 10,
        name: 'vw_user_profile',
        resourceType: 'view',
      },
    ]

    expect(toAssistantDatabasePayload(databaseList)).toEqual([
      {
        dbResourceType: 'table',
        dbTableId: 10,
      },
      {
        dbResourceType: 'view',
        dbViewId: 10,
      },
    ])
    expect(createAssistantDatabaseKey(databaseList[0])).not.toBe(
      createAssistantDatabaseKey(databaseList[2])
    )
  })
})
