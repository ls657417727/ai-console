import { describe, expect, it } from 'vitest'
import {
  buildPortalReleasePlatformConfig,
  createDefaultPortalPublishRangeState,
  getEnabledPortalPublishRangeValues,
  hasEnabledPortalPublishRange,
} from './platform-publish'

describe('platform-publish', () => {
  it('默认勾选全部门户发布范围', () => {
    expect(createDefaultPortalPublishRangeState()).toEqual({
      agentSquare: true,
      aiPortalPc: true,
      aiPortalMobile: true,
    })
  })

  it('将已选门户范围转换为接口需要的发布范围数组', () => {
    expect(
      getEnabledPortalPublishRangeValues({
        agentSquare: true,
        aiPortalPc: false,
        aiPortalMobile: true,
      })
    ).toEqual(['agent_square', 'ai_portal_mobile'])
  })

  it('生成包含复制策略和发布范围的门户发布配置', () => {
    expect(
      buildPortalReleasePlatformConfig('template_usage', {
        agentSquare: true,
        aiPortalPc: true,
        aiPortalMobile: false,
      })
    ).toEqual({
      allow_copy: 'template_usage',
      publish_range: ['agent_square', 'ai_portal_pc'],
    })
  })

  it('能识别门户发布范围是否至少选择了一项', () => {
    expect(
      hasEnabledPortalPublishRange({
        agentSquare: false,
        aiPortalPc: false,
        aiPortalMobile: false,
      })
    ).toBe(false)
  })
})
