import { describe, expect, it } from 'vitest'
import type { MathLogDetailMessage } from '../type'
import {
  adaptMathLogDetailMessage,
  buildMathLogDetailConversationModules,
  getMathLogDetailMessageChart,
  getMathLogDetailMessageSql,
} from './message-adapter'
import {
  getMathLogDetailScheduledTaskTarget,
  getMathLogDetailTargetMessageId,
} from './utils'

const USER_MESSAGE: MathLogDetailMessage = {
  messageId: 7097,
  isBot: true,
  category: 'question',
  createdTime: '2026-04-20 17:40:26',
  blocks: [
    {
      type: 'text',
      text: '列出当前数据库中所有的数据',
      format: 'markdown',
    },
  ],
  meta: {
    type: 'human',
    sender: '',
    liked: 0,
    copied: 1,
    source: 0,
  },
}

const ASSISTANT_MESSAGE_WITH_VISUALIZATION: MathLogDetailMessage = {
  messageId: 7098,
  isBot: true,
  category: 'output_msg',
  createdTime: '2026-04-20 17:40:29',
  blocks: [
    {
      type: 'text',
      text: 'SQL生成结果：\n共返回 1 条数据。',
      format: 'markdown',
    },
    {
      type: 'visualization',
      visualization: {
        type: 'query_result',
        active_tab: 'data',
        tabs: {
          data: {
            columns: [
              { key: 'id', title: 'id' },
              { key: 'uid', title: 'uid' },
            ],
            rows: [
              {
                id: 11,
                uid: 'admin',
              },
            ],
            total: 1,
          },
          sql: {
            text: 'SELECT * FROM view_ttt1 WHERE is_test = FALSE',
            dialect: null,
          },
        },
        summary: '该 SQL 查询语句用于列出当前数据库中的所有数据。',
      },
    },
    {
      type: 'sql',
      text: 'SELECT * FROM view_ttt1 WHERE is_test = FALSE',
      dialect: null,
    },
    {
      type: 'table',
      columns: [
        { key: 'id', title: 'id' },
        { key: 'uid', title: 'uid' },
      ],
      rows: [
        {
          id: 11,
          uid: 'admin',
        },
      ],
      total: 1,
      truncated: false,
    },
  ],
  meta: {
    type: 'over',
    sender: '',
    liked: 2,
    copied: 0,
    remark: '内容表达不清晰',
    source: 0,
  },
}

const PURE_OVER_MESSAGE: MathLogDetailMessage = {
  messageId: 7099,
  isBot: true,
  category: 'output_msg',
  createdTime: '2026-04-20 17:40:31',
  blocks: [],
  meta: {
    type: 'over',
    sender: '',
    liked: 0,
    copied: 0,
    source: 0,
  },
}

const ASSISTANT_MESSAGE_WITH_TABLE_SQL: MathLogDetailMessage = {
  messageId: 7100,
  isBot: true,
  category: 'output_msg',
  createdTime: '2026-04-20 17:40:32',
  blocks: [
    {
      type: 'text',
      text: '以下是查询结果。',
      format: 'markdown',
    },
    {
      type: 'sql',
      text: 'SELECT id, uid FROM view_ttt1',
      dialect: null,
    },
    {
      type: 'table',
      columns: [
        { key: 'id', title: 'id' },
        { key: 'uid', title: 'uid' },
      ],
      rows: [
        {
          id: 11,
          uid: 'admin',
        },
      ],
      total: 1,
      truncated: false,
    },
  ],
  meta: {
    type: 'assistant',
    sender: '',
    liked: 0,
    copied: 0,
    source: 0,
  },
}

describe('math log 详情消息适配', () => {
  it('会把 human question 消息适配成用户消息', () => {
    const result = adaptMathLogDetailMessage(USER_MESSAGE)

    expect(result).not.toBeNull()
    expect(result?.role).toBe('user')
    expect(result?.text).toBe('列出当前数据库中所有的数据')
    expect(result?.id).toBe('7097')
  })

  it('会优先使用 visualization block 作为图表载荷', () => {
    const result = adaptMathLogDetailMessage(
      ASSISTANT_MESSAGE_WITH_VISUALIZATION
    )

    expect(result).not.toBeNull()
    expect(result?.role).toBe('assistant')
    expect(result?.chart?.summary).toBe(
      '该 SQL 查询语句用于列出当前数据库中的所有数据。'
    )
    expect(result?.chart?.tabs?.data?.rows?.[0]).toEqual({
      id: 11,
      uid: 'admin',
    })
  })

  it('会过滤没有可见内容的 over 结束帧', () => {
    expect(adaptMathLogDetailMessage(PURE_OVER_MESSAGE)).toBeNull()
  })

  it('会保留带可见内容的 over 消息', () => {
    const result = adaptMathLogDetailMessage(
      ASSISTANT_MESSAGE_WITH_VISUALIZATION
    )

    expect(result).not.toBeNull()
    expect(result?.role).toBe('assistant')
    expect(result?.text).toContain('SQL生成结果')
  })

  it('在没有 visualization 时不再合成前端图表载荷', () => {
    const chart = getMathLogDetailMessageChart(ASSISTANT_MESSAGE_WITH_TABLE_SQL)

    expect(chart).toBeNull()
  })

  it('会按一问一答整理模块列表', () => {
    const modules = buildMathLogDetailConversationModules([
      USER_MESSAGE,
      ASSISTANT_MESSAGE_WITH_TABLE_SQL,
      PURE_OVER_MESSAGE,
    ])

    expect(modules).toHaveLength(1)
    expect(modules[0].question?.messageId).toBe(7097)
    expect(modules[0].answer.messageId).toBe(7100)
  })

  it('会从回答消息里提取 SQL 作为定时任务目标', () => {
    const target = getMathLogDetailScheduledTaskTarget(
      {
        id: 1,
        sessionId: 'session-1',
        agentId: 'agent-1',
        userId: 'user-1',
        resultStatus: 'SUCCESS',
        hasRisk: 0,
        createdTime: '2026-04-20 17:40:32',
        chatHistory: [USER_MESSAGE, ASSISTANT_MESSAGE_WITH_TABLE_SQL],
      },
      {
        id: '7097-7100',
        question: USER_MESSAGE,
        answer: ASSISTANT_MESSAGE_WITH_TABLE_SQL,
      }
    )

    expect(getMathLogDetailMessageSql(ASSISTANT_MESSAGE_WITH_TABLE_SQL)).toBe(
      'SELECT id, uid FROM view_ttt1'
    )
    expect(target).toEqual({
      messageId: 7100,
      questionText: '列出当前数据库中所有的数据',
      sqlText: 'SELECT id, uid FROM view_ttt1',
    })
  })

  it('会在定位详情目标消息时跳过纯结束帧', () => {
    const targetMessageId = getMathLogDetailTargetMessageId([
      USER_MESSAGE,
      ASSISTANT_MESSAGE_WITH_TABLE_SQL,
      PURE_OVER_MESSAGE,
    ])

    expect(targetMessageId).toBe('7100')
  })
})
