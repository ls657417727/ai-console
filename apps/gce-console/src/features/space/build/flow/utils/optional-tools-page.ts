import { AxiosError } from 'axios'
import type { PageDataModelToolsTypeResponse } from '@/servers'

export const createEmptyToolsPage = (): PageDataModelToolsTypeResponse => ({
  page: { total: 0, size: 0 },
  content: [],
})

export const isIgnorableToolsPageError = (error: unknown) =>
  error instanceof AxiosError && error.response?.status === 500

export const fetchOptionalToolsPage = async (
  fetcher: () => Promise<PageDataModelToolsTypeResponse | undefined>,
  source: string
): Promise<PageDataModelToolsTypeResponse> => {
  try {
    return (await fetcher()) ?? createEmptyToolsPage()
  } catch (error) {
    if (isIgnorableToolsPageError(error)) {
      console.error(`[${source}] assistantModelToolsPageGet failed`, error)
      return createEmptyToolsPage()
    }
    throw error
  }
}
