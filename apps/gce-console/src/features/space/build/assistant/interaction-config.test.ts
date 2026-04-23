import { describe, expect, it } from 'vitest'
import { toAssistantWsInteractionConfig } from './interaction-config'

describe('toAssistantWsInteractionConfig', () => {
  it('将交互配置转换为 websocket 需要的蛇形字段', () => {
    const output = toAssistantWsInteractionConfig({
      deepThinking: true,
      multiTurn: 1,
      webSearch: 'true',
      fileUpload: 'off',
      voice_input: '1',
    })

    expect(output).toEqual({
      deep_thinking: true,
      multi_turn: true,
      web_search: true,
      file_upload: false,
      voice_input: true,
    })
  })

  it('空配置回退默认值', () => {
    expect(toAssistantWsInteractionConfig(undefined)).toEqual({
      deep_thinking: false,
      multi_turn: false,
      web_search: false,
      file_upload: false,
      voice_input: false,
    })
  })
})
