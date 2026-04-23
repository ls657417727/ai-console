import type { RequestResult } from '@/servers/request/request'
import {
  portalScheduledTaskCenterListGet,
  type PortalScheduledTaskCenterListGetParams,
} from '@/servers'
import type {
  PortalScheduledTaskCenterListResponse,
  SimpleResponsePortalScheduledTaskCenterListResponse,
} from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'

export type SubscribePageParams = Omit<
  PortalScheduledTaskCenterListGetParams,
  'space_id'
> & {
  space_id?: number
}

const EMPTY_SUBSCRIBE_PAGE: PortalScheduledTaskCenterListResponse = {
  content: [],
  page: {
    total: 0,
    size: 0,
  },
}

// fetchSubscribePage: 根据个人空间查询订阅中心列表。
export const fetchSubscribePage = async (
  params: SubscribePageParams
): Promise<RequestResult<SimpleResponsePortalScheduledTaskCenterListResponse>> => {
  if (!params.space_id) {
    return {
      data: EMPTY_SUBSCRIBE_PAGE,
      error: null,
    }
  }

  return portalScheduledTaskCenterListGet({
    ...params,
    space_id: params.space_id,
  })
}
