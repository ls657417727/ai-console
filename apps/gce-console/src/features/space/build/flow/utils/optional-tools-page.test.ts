import { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { describe, expect, it, vi } from 'vitest'
import {
  createEmptyToolsPage,
  fetchOptionalToolsPage,
  isIgnorableToolsPageError,
} from './optional-tools-page'

const createAxiosError = (status: number) =>
  new AxiosError(
    `request failed: ${status}`,
    undefined,
    {} as InternalAxiosRequestConfig,
    undefined,
    {
      status,
      statusText: String(status),
      headers: {},
      config: {} as InternalAxiosRequestConfig,
      data: {},
    }
  )

describe('optional-tools-page', () => {
  it('500 错误时返回空工具页，避免工作流页面跳转', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    const result = await fetchOptionalToolsPage(async () => {
      throw createAxiosError(500)
    }, 'flow.sidebar')

    expect(result).toEqual(createEmptyToolsPage())
    expect(spy).toHaveBeenCalled()

    spy.mockRestore()
  })

  it('非 500 错误继续抛出，保留鉴权等全局处理', async () => {
    await expect(
      fetchOptionalToolsPage(async () => {
        throw createAxiosError(403)
      }, 'flow.sidebar')
    ).rejects.toBeInstanceOf(AxiosError)
  })

  it('仅 500 被视为可忽略错误', () => {
    expect(isIgnorableToolsPageError(createAxiosError(500))).toBe(true)
    expect(isIgnorableToolsPageError(createAxiosError(401))).toBe(false)
    expect(isIgnorableToolsPageError(new Error('boom'))).toBe(false)
  })
})
