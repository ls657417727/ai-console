import { describe, expect, it } from 'vitest'
import {
  createDbGptDatabaseSelectorValue,
  normalizeDbGptDatabaseSelectorValue,
  toAssistantDatabaseItems,
} from './db-gpt-database'

describe('db-gpt-database', () => {
  it('将助手侧数据库选择转换为后端要求的 database_id 结构', () => {
    expect(
      createDbGptDatabaseSelectorValue([
        {
          id: 12,
          name: 'order_view',
          resourceType: 'table',
        },
        {
          id: 31,
          name: 'external_order_view',
          resourceType: 'view',
        },
      ])
    ).toEqual({
      value: [
        {
          key: 12,
          resource_type: 'space_table',
        },
        {
          key: 31,
          resource_type: 'external_view',
        },
      ],
    })
  })

  it('能把 database_id 结构还原为页面可消费的数据库资源', () => {
    expect(
      toAssistantDatabaseItems({
        value: [
          {
            key: 12,
            resource_type: 'space_table',
          },
          {
            key: 31,
            resource_type: 'external_view',
          },
        ],
      })
    ).toEqual([
      {
        id: 12,
        name: '12',
        resourceType: 'table',
      },
      {
        id: 31,
        name: '31',
        resourceType: 'view',
      },
    ])
  })

  it('会过滤非法的 database_id 数据', () => {
    expect(
      normalizeDbGptDatabaseSelectorValue({
        value: [
          {
            key: 12,
            resource_type: 'space_table',
          },
          {
            key: 'invalid',
            resource_type: 'space_table',
          },
          {
            key: 99,
            resource_type: 'unknown',
          },
        ],
      })
    ).toEqual({
      value: [
        {
          key: 12,
          resource_type: 'space_table',
        },
      ],
    })
  })
})
