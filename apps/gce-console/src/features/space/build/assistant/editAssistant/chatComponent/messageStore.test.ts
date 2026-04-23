import { beforeEach, describe, expect, it } from 'vitest'
import { buildPreviewMessages, getPreviewMessageText } from './previewMessageAdapter'
import { shouldPreserveAnswerCategory, useMessageStore } from './messageStore'

const resetMessageStore = () => {
  useMessageStore.setState({
    running: false,
    chatId: '',
    historyEnd: false,
    awaitingReply: false,
    messages: [],
    hisMessages: [],
    showGuideQuestion: false,
  })
}

beforeEach(() => {
  resetMessageStore()
})

describe('shouldPreserveAnswerCategory', () => {
  it('answer 收到 close + processing 时保留 answer 分类', () => {
    expect(
      shouldPreserveAnswerCategory(
        { category: 'answer' },
        { category: 'processing', type: 'close' }
      )
    ).toBe(true)
  })

  it('answer 收到 close 且 category 缺失时仍保留 answer 分类', () => {
    expect(
      shouldPreserveAnswerCategory(
        { category: 'answer' },
        { type: 'close' }
      )
    ).toBe(true)
  })

  it('close 包携带可见文本时仍保留 answer 分类', () => {
    expect(
      shouldPreserveAnswerCategory(
        { category: 'answer' },
        { category: 'processing', type: 'close' }
      )
    ).toBe(true)
  })

  it('非 answer 消息不会命中保留规则', () => {
    expect(
      shouldPreserveAnswerCategory(
        { category: 'processing' },
        { category: 'processing', type: 'close' }
      )
    ).toBe(false)
  })

  it('非 close processing 不会命中保留规则', () => {
    expect(
      shouldPreserveAnswerCategory(
        { category: 'answer' },
        { category: 'processing', type: 'end' }
      )
    ).toBe(false)
  })
})

describe('end_cover answer merge guard', () => {
  it('end_cover answer 前有 processing 文本时，answer 不能被 pop 掉', () => {
    const store = useMessageStore.getState()

    store.createSendMsg({ input: '测试当前数据库的性能以及数据可用性' }, 'input')
    store.createWsMsg({
      type: 'start',
      category: 'processing',
      message: '',
      end: false,
    })
    store.updateCurrentMessage({
      type: 'stream',
      category: 'processing',
      message: '发起测试',
      end: false,
    })
    store.updateCurrentMessage({
      type: 'end',
      category: 'processing',
      message: '发起测试',
      end: true,
    })

    store.createWsMsg({
      type: 'start',
      category: 'answer',
      message: '',
      end: false,
    })
    store.updateCurrentMessage({
      type: 'end_cover',
      category: 'answer',
      message:
        '再次查询数据库时仍出现异常循环相关的错误，目前无法从数据库获取数据。',
      end: true,
      message_id: 7990,
    })

    const preview = buildPreviewMessages(useMessageStore.getState().messages)
    const answer = preview.find((item) => item.category === 'answer')

    expect(answer).toBeDefined()
    expect(getPreviewMessageText(answer!)).toContain('再次查询数据库时仍出现异常循环相关的错误')
  })
})

describe('tool run log matching', () => {
  it('tool start/end 会按 extra.run_id 匹配到同一条消息', () => {
    const store = useMessageStore.getState()

    store.createSendMsg({ input: '测试工具' }, 'input')
    store.createWsMsg({
      type: 'start',
      category: 'tool',
      message: {
        tool_key: 'query_database_table_ttt1',
      },
      extra: { run_id: 'run-1' },
      end: false,
    })

    store.updateCurrentMessage({
      type: 'end',
      category: 'tool',
      message: {
        tool_key: 'query_database_table_ttt1',
        output: '工具输出内容',
        input_str: "{'query': '查询数据库'}",
      },
      extra: { run_id: 'run-1' },
      end: true,
    })

    const toolMessages = useMessageStore
      .getState()
      .messages.filter((item) => item.category === 'tool')

    expect(toolMessages).toHaveLength(1)
    expect(toolMessages[0].end).toBe(true)
    expect(toolMessages[0].message).toEqual({
      tool_key: 'query_database_table_ttt1',
      output: '工具输出内容',
      input_str: "{'query': '查询数据库'}",
    })
  })
})

describe('awaitingReply with hidden processing', () => {
  it('收到 processing start 和 stream 时仍保持等待态，直到工具 start 出现', () => {
    const store = useMessageStore.getState()

    store.createSendMsg({ input: '测试问题' }, 'input')
    expect(useMessageStore.getState().awaitingReply).toBe(true)

    store.createWsMsg({
      type: 'start',
      category: 'processing',
      message: '',
      end: false,
    })
    expect(useMessageStore.getState().awaitingReply).toBe(true)

    store.updateCurrentMessage({
      type: 'stream',
      category: 'processing',
      message: '正在调用工具',
      end: false,
    })
    expect(useMessageStore.getState().awaitingReply).toBe(true)

    store.createWsMsg({
      type: 'start',
      category: 'tool',
      message: { tool_key: 'query_database_table_ttt1' },
      extra: { run_id: 'run-2' },
      end: false,
    })
    expect(useMessageStore.getState().awaitingReply).toBe(false)
  })
})

describe('awaitingReply with active tool run log', () => {
  it('tool start 后 processing stream 不会结束工具 loading，也不会显示额外等待态', () => {
    const store = useMessageStore.getState()

    store.createSendMsg({ input: '测试工具中 loading' }, 'input')
    expect(useMessageStore.getState().awaitingReply).toBe(true)

    store.createWsMsg({
      type: 'start',
      category: 'tool',
      message: { tool_key: 'query_database_table_ttt1' },
      extra: { run_id: 'run-loading' },
      end: false,
    })
    expect(useMessageStore.getState().awaitingReply).toBe(false)

    store.updateCurrentMessage({
      type: 'stream',
      category: 'processing',
      message: '工具执行中',
      end: false,
    })

    const toolMessage = useMessageStore
      .getState()
      .messages.find((item) => item.category === 'tool')

    expect(toolMessage?.end).toBe(false)
    expect(useMessageStore.getState().awaitingReply).toBe(false)
  })

  it('tool end 后收到 processing start 会重新进入等待态，用于工具间过渡', () => {
    const store = useMessageStore.getState()

    store.createSendMsg({ input: '测试工具过渡 loading' }, 'input')
    store.createWsMsg({
      type: 'start',
      category: 'tool',
      message: { tool_key: 'query_database_table_ttt1' },
      extra: { run_id: 'run-transition' },
      end: false,
    })
    store.updateCurrentMessage({
      type: 'end',
      category: 'tool',
      message: {
        tool_key: 'query_database_table_ttt1',
        output: '工具执行完成',
      },
      extra: { run_id: 'run-transition' },
      end: true,
    })
    expect(useMessageStore.getState().awaitingReply).toBe(false)

    store.createWsMsg({
      type: 'start',
      category: 'processing',
      message: '',
      end: false,
    })
    expect(useMessageStore.getState().awaitingReply).toBe(true)
  })

  it('processing start 后下一次 tool start 会结束过渡等待态', () => {
    const store = useMessageStore.getState()

    store.createSendMsg({ input: '测试工具间过渡' }, 'input')
    store.createWsMsg({
      type: 'start',
      category: 'processing',
      message: '',
      end: false,
    })
    expect(useMessageStore.getState().awaitingReply).toBe(true)

    store.createWsMsg({
      type: 'start',
      category: 'tool',
      message: { tool_key: 'query_database_table_ttt2' },
      extra: { run_id: 'run-transition-next' },
      end: false,
    })
    expect(useMessageStore.getState().awaitingReply).toBe(false)
  })
})

describe('awaitingReply', () => {
  it('发送后进入等待态，收到 processing start 时仍保持等待态', () => {
    const store = useMessageStore.getState()

    store.createSendMsg({ input: '测试问题' }, 'input')
    expect(useMessageStore.getState().awaitingReply).toBe(true)

    store.createWsMsg({
      type: 'start',
      category: 'processing',
      message: '',
      end: false,
    })
    expect(useMessageStore.getState().awaitingReply).toBe(true)
  })

  it('发送后进入等待态，收到可展示消息后结束等待态', () => {
    const store = useMessageStore.getState()

    store.createSendMsg({ input: '测试问题' }, 'input')
    expect(useMessageStore.getState().awaitingReply).toBe(true)

    store.createWsMsg({
      type: 'start',
      category: 'tool',
      message: { tool_key: 'query_database_table_ttt1' },
      extra: { run_id: 'run-visible' },
      end: false,
    })
    expect(useMessageStore.getState().awaitingReply).toBe(false)
  })
})
