import type { QueryClient } from '@tanstack/react-query'
import {
  spaceSpaceGetGroupSpacesUserGet,
  spaceSpaceGetPersonSpaceGet,
  type SpacePageResponseDetail,
  type SpaceSpaceGetGroupSpacesUserGetResult,
} from '@/servers'

export const TEAM_SPACE_LIST_QUERY_KEY = ['teamSpaceList'] as const
export const TEAM_SPACE_PAGE_SIZE = 10

type TeamSpaceCacheResult = SpaceSpaceGetGroupSpacesUserGetResult

export interface AppendTeamSpacesPageResult {
  cache: TeamSpaceCacheResult
  hasMore: boolean
  teamTotal: number
  loadedTeamCount: number
  error: unknown
}

const dedupeSpaces = (spaces: SpacePageResponseDetail[]) => {
  const ids = new Set<number>()
  const result: SpacePageResponseDetail[] = []
  spaces.forEach((item) => {
    if (!item?.id || ids.has(item.id)) return
    ids.add(item.id)
    result.push(item)
  })
  return result
}

const normalizeSpaceOrder = (spaces: SpacePageResponseDetail[]) => {
  const own = spaces.filter((item) => item.type === 1)
  const team = spaces.filter((item) => item.type === 2)
  const other = spaces.filter((item) => item.type !== 1 && item.type !== 2)
  return [...own, ...team, ...other]
}

const buildSpaceCacheResult = (
  spaces: SpacePageResponseDetail[],
  teamTotal: number
): TeamSpaceCacheResult => ({
  data: {
    page: {
      total: teamTotal,
      size: TEAM_SPACE_PAGE_SIZE,
    },
    content: normalizeSpaceOrder(dedupeSpaces(spaces)),
  },
  error: null,
})

export const getCachedSpaceResult = (queryClient: QueryClient) =>
  queryClient.getQueryData<TeamSpaceCacheResult>(TEAM_SPACE_LIST_QUERY_KEY)

export const getCachedSpaceList = (queryClient: QueryClient) =>
  getCachedSpaceResult(queryClient)?.data?.content ?? []

const getCachedTeamTotal = (queryClient: QueryClient) => {
  const cached = getCachedSpaceResult(queryClient)
  return cached?.data?.page?.total ?? getCachedSpaceList(queryClient).filter((item) => item.type === 2).length
}

const getTeamSpaceById = async (spaceId: number) => {
  const res = await spaceSpaceGetGroupSpacesUserGet({
    space_id: spaceId,
    type: 2,
    current: 1,
    size: 1,
  })
  if (res.error) return undefined
  return res.data?.content?.[0]
}

const getPersonSpaceById = async (spaceId: number) => {
  const res = await spaceSpaceGetPersonSpaceGet()
  if (res.error || !res.data || res.data.id !== spaceId) return undefined
  return res.data
}

export const fetchSpaceDetailById = async (
  spaceId: number,
  spaceType?: number
) => {
  if (!spaceId) return undefined

  if (spaceType === 1) {
    return (await getPersonSpaceById(spaceId)) ?? (await getTeamSpaceById(spaceId))
  }

  if (spaceType === 2) {
    return (await getTeamSpaceById(spaceId)) ?? (await getPersonSpaceById(spaceId))
  }

  return (await getPersonSpaceById(spaceId)) ?? (await getTeamSpaceById(spaceId))
}

export const fetchInitialUserSpaces = async (): Promise<TeamSpaceCacheResult> => {
  const [personRes, teamRes] = await Promise.all([
    spaceSpaceGetPersonSpaceGet(),
    spaceSpaceGetGroupSpacesUserGet({
      type: 2,
      current: 1,
      size: TEAM_SPACE_PAGE_SIZE,
    }),
  ])

  if (personRes.error && teamRes.error) {
    return {
      data: undefined,
      error: teamRes.error || personRes.error,
    }
  }

  const personSpace = !personRes.error ? personRes.data : undefined
  const teamSpaces = !teamRes.error ? teamRes.data?.content ?? [] : []
  const teamTotal = !teamRes.error
    ? teamRes.data?.page?.total ?? teamSpaces.length
    : teamSpaces.length

  return buildSpaceCacheResult(
    [...(personSpace ? [personSpace] : []), ...teamSpaces],
    teamTotal
  )
}

export const refreshUserSpaceCache = async (queryClient: QueryClient) => {
  const result = await fetchInitialUserSpaces()
  if (!result.error) {
    queryClient.setQueryData(TEAM_SPACE_LIST_QUERY_KEY, result)
  }
  return result
}

export const appendTeamSpacesPage = async (
  queryClient: QueryClient,
  nextPage: number
): Promise<AppendTeamSpacesPageResult> => {
  const cachedSpaces = getCachedSpaceList(queryClient)
  const teamSpaces = cachedSpaces.filter((item) => item.type === 2)
  const nonTeamSpaces = cachedSpaces.filter((item) => item.type !== 2)

  const teamRes = await spaceSpaceGetGroupSpacesUserGet({
    type: 2,
    current: nextPage,
    size: TEAM_SPACE_PAGE_SIZE,
  })

  if (teamRes.error) {
    const fallbackTotal = getCachedTeamTotal(queryClient)
    const fallbackCache = buildSpaceCacheResult(cachedSpaces, fallbackTotal)
    return {
      cache: fallbackCache,
      hasMore: teamSpaces.length < fallbackTotal,
      teamTotal: fallbackTotal,
      loadedTeamCount: teamSpaces.length,
      error: teamRes.error,
    }
  }

  const nextTeamSpaces = dedupeSpaces([
    ...teamSpaces,
    ...(teamRes.data?.content ?? []),
  ])
  const teamTotal = teamRes.data?.page?.total ?? nextTeamSpaces.length
  const cache = buildSpaceCacheResult([...nonTeamSpaces, ...nextTeamSpaces], teamTotal)

  queryClient.setQueryData(TEAM_SPACE_LIST_QUERY_KEY, cache)

  return {
    cache,
    hasMore: nextTeamSpaces.length < teamTotal,
    teamTotal,
    loadedTeamCount: nextTeamSpaces.length,
    error: null,
  }
}

export const fetchAllTeamSpaceIds = async () => {
  const ids = new Set<number>()
  let currentPage = 1
  let total = 0

  while (true) {
    const teamRes = await spaceSpaceGetGroupSpacesUserGet({
      type: 2,
      current: currentPage,
      size: TEAM_SPACE_PAGE_SIZE,
    })

    if (teamRes.error) break

    const content = teamRes.data?.content ?? []
    content.forEach((item) => {
      if (item.id) {
        ids.add(item.id)
      }
    })

    total = teamRes.data?.page?.total ?? ids.size
    if (!content.length || ids.size >= total) break

    currentPage += 1
  }

  return ids
}

export const ensureSpaceInCache = async (
  spaceId: number,
  queryClient: QueryClient,
  spaceType?: number
) => {
  if (!spaceId) return undefined

  const cached = getCachedSpaceList(queryClient).find((item) => item.id === spaceId)
  if (cached) return cached

  const detail = await fetchSpaceDetailById(spaceId, spaceType)
  if (!detail) return undefined

  const currentSpaces = getCachedSpaceList(queryClient)
  const teamTotal = getCachedTeamTotal(queryClient)
  const cache = buildSpaceCacheResult([...currentSpaces, detail], teamTotal)
  queryClient.setQueryData(TEAM_SPACE_LIST_QUERY_KEY, cache)

  return detail
}
