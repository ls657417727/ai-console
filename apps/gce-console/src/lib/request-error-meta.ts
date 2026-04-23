export type RequestErrorMeta = {
  httpStatus?: number
  bizCode?: string
  isCanceled: boolean
}

const FORBIDDEN_BIZ_CODE = '03000001'

const asRecord = (value: unknown): Record<string, unknown> | undefined => {
  if (typeof value !== 'object' || value === null) return undefined
  return value as Record<string, unknown>
}

const asString = (value: unknown): string | undefined => {
  if (typeof value === 'string') return value
  if (typeof value === 'number') return String(value)
  return undefined
}

const asNumber = (value: unknown): number | undefined => {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : undefined
  }
  return undefined
}

export const extractRequestErrorMeta = (error: unknown): RequestErrorMeta => {
  const errObj = asRecord(error)
  const response = asRecord(errObj?.response)
  const responseData = asRecord(response?.data)

  const httpStatus = asNumber(response?.status)
  const bizCode = asString(responseData?.code)

  const code = asString(errObj?.code)
  const name = asString(errObj?.name)
  const isCanceled = code === 'ERR_CANCELED' || name === 'CanceledError'

  return {
    httpStatus,
    bizCode,
    isCanceled,
  }
}

export const isForbiddenAccessError = (error: unknown): boolean => {
  const { bizCode } = extractRequestErrorMeta(error)
  if (bizCode === FORBIDDEN_BIZ_CODE) return true
  return false
}
