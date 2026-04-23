export type PortalPublishRangeKey =
  | 'agentSquare'
  | 'aiPortalPc'
  | 'aiPortalMobile'

export type PortalPublishRangeState = Record<PortalPublishRangeKey, boolean>

const PORTAL_PUBLISH_RANGE_API_VALUE_MAP: Record<
  PortalPublishRangeKey,
  string
> = {
  agentSquare: 'agent_square',
  aiPortalPc: 'ai_portal_pc',
  aiPortalMobile: 'ai_portal_mobile',
}

export const createDefaultPortalPublishRangeState =
  (): PortalPublishRangeState => ({
    agentSquare: true,
    aiPortalPc: true,
    aiPortalMobile: true,
  })

export const hasEnabledPortalPublishRange = (
  publishRange: PortalPublishRangeState
) => Object.values(publishRange).some(Boolean)

export const getEnabledPortalPublishRangeValues = (
  publishRange: PortalPublishRangeState
) =>
  (Object.keys(PORTAL_PUBLISH_RANGE_API_VALUE_MAP) as PortalPublishRangeKey[])
    .filter((key) => publishRange[key])
    .map((key) => PORTAL_PUBLISH_RANGE_API_VALUE_MAP[key])

export const buildPortalReleasePlatformConfig = (
  copyPolicy: 'template_usage' | 'no',
  publishRange: PortalPublishRangeState
) => ({
  allow_copy: copyPolicy,
  publish_range: getEnabledPortalPublishRangeValues(publishRange),
})
