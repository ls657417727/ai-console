import { describe, expect, it } from 'vitest'
import { getOutputInteractionType } from './output-node'

describe('getOutputInteractionType', () => {
  it('能从 output_result 中读取交互类型', () => {
    expect(
      getOutputInteractionType({
        group_params: [
          {
            params: [
              { key: 'message', value: { msg: '', files: [] } },
              { key: 'output_result', value: { type: 'input', value: '' } },
            ],
          },
        ],
      })
    ).toBe('input')
  })

  it('当 output_result 缺失时返回空字符串而不是抛错', () => {
    expect(
      getOutputInteractionType({
        group_params: [
          {
            params: [{ key: 'message', value: { msg: '', files: [] } }],
          },
        ],
      })
    ).toBe('')
  })

  it('当 output_result 结构异常时返回空字符串', () => {
    expect(
      getOutputInteractionType({
        group_params: [
          {
            params: [{ key: 'output_result', value: 'text' }],
          },
        ],
      })
    ).toBe('')
  })
})
