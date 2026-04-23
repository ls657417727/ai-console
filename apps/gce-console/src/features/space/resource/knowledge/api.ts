import appConfig from '@/config/app'
import {
  configGetKnowledgeLlmGet,
  configGetWorkflowLlmGet,
  knowledgeKnowledgeAtaiDownloadPost,
  knowledgeKnowledgeCopyKnowledgePost,
  knowledgeKnowledgeCreatePost,
  knowledgeKnowledgeDeleteKnowledgeChunkPost,
  knowledgeKnowledgeDeleteKnowledgePost,
  knowledgeKnowledgeDeleteKnowledgeFilePost,
  knowledgeKnowledgeDeletePreviewFileChunkPost,
  knowledgeKnowledgeDownloadPost,
  knowledgeKnowledgeFileBboxGet,
  knowledgeKnowledgeFileListByKnowledgeIdGet,
  knowledgeKnowledgeFileShareGet,
  knowledgeKnowledgeGetKnowledgeChunkGet,
  knowledgeKnowledgeGetKnowledgeGet,
  knowledgeKnowledgeInfoGet,
  knowledgeKnowledgePreviewFileChunkPost,
  knowledgeKnowledgePreviewStatusGet,
  knowledgeKnowledgeProcessPost,
  knowledgeKnowledgeProcessRebuildPost,
  knowledgeKnowledgeQaAddPost,
  knowledgeKnowledgeQaAutoQuestionPost,
  knowledgeKnowledgeQaCopyPost,
  knowledgeKnowledgeQaDeletePost,
  knowledgeKnowledgeQaDetailGet,
  knowledgeKnowledgeQaExportByKnowledgeIdPost,
  knowledgeKnowledgeQaExportTemplateGet,
  knowledgeKnowledgeQaFileListByQaKnowledgeIdGet,
  knowledgeKnowledgeQaImportByQaKnowledgeIdPost,
  knowledgeKnowledgeQaPreviewByQaKnowledgeIdPost,
  knowledgeKnowledgeQaStatusSwitchPost,
  knowledgeKnowledgeRetryPost,
  knowledgeKnowledgeUpdateKnowledgeChunkPost,
  knowledgeKnowledgeUpdateKnowledgePost,
  knowledgeKnowledgeUpdatePreviewFileChunkPost,
  knowledgeKnowledgeUploadPost,
  workflowCreatePost,
} from '@/servers'
import { axiosInstance } from '@/servers/request/request'

const getSpaceIdFromStorage = () => {
  if (typeof window === 'undefined') return undefined
  const raw = localStorage.getItem(appConfig.localStorage.activeSpaceIdKey)
  const id = raw ? Number(raw) : undefined
  return Number.isFinite(id) ? id : undefined
}

const ensureSpaceId = (spaceId?: number) => {
  const resolved = spaceId ?? getSpaceIdFromStorage()
  if (!resolved) {
    throw new Error('space_id is required for knowledge requests')
  }
  return resolved
}

const normalizePageResult = (res: any) => {
  if (!res) return { data: [], total: 0 }
  if (Array.isArray(res)) return { data: res, total: res.length }

  const list =
    res.data || res.list || res.content || res.items || res.records || []
  const total =
    typeof res.total === 'number'
      ? res.total
      : typeof res.page?.total === 'number'
        ? res.page.total
        : typeof res.page?.totalCount === 'number'
          ? res.page.totalCount
          : Array.isArray(list)
            ? list.length
            : 0

  return {
    ...res,
    data: Array.isArray(list) ? list : [],
    total,
  }
}

const toFlag = (value: any) => {
  if (value === undefined || value === null) return undefined
  if (typeof value === 'boolean') return value ? 1 : 0
  return value
}

const normalizeProcessPayload = (payload: any, spaceId?: number) => {
  const resolvedSpaceId = ensureSpaceId(
    spaceId ?? payload.space_id ?? payload.spaceId
  )
  const knowledgeId = Number(payload.knowledge_id ?? payload.knowledgeId)
  return {
    knowledgeId,
    spaceId: resolvedSpaceId,
    separator: payload.separator,
    separatorRule: payload.separator_rule ?? payload.separatorRule,
    chunkSize: payload.chunk_size ?? payload.chunkSize,
    chunkOverlap: payload.chunk_overlap ?? payload.chunkOverlap,
    retainImages: toFlag(payload.retain_images ?? payload.retainImages),
    forceOcr: toFlag(payload.force_ocr ?? payload.forceOcr),
    enableFormula: toFlag(payload.enable_formula ?? payload.enableFormula),
    filterPageHeaderFooter: toFlag(
      payload.filter_page_header_footer ??
        payload.fileter_page_header_footer ??
        payload.filterPageHeaderFooter
    ),
    cache: payload.cache,
    fileList: (payload.file_list ?? payload.fileList ?? []).map(
      (file: any) => ({
        filePath: file.file_path ?? file.filePath ?? '',
        excelRule: file.excel_rule ?? file.excelRule,
      })
    ),
  }
}

export type KnowledgeChunkImageParam = {
  originSrc: string
  file_name: string
  knowledge_id: number
  space_id: number
}

export type KnowledgeChunkImageParamMap = Record<
  string,
  KnowledgeChunkImageParam
>

const MARKDOWN_IMAGE_REGEX = /!\[[^\]]*?\]\((<[^>]*>|[^)]+)\)/g
const KNOWLEDGE_IMAGE_PATH_REGEX = /\/atai\/knowledge\/images\/(\d+)\//

const normalizeImageSource = (raw: string) => {
  const value = raw.trim()
  if (value.startsWith('<') && value.endsWith('>')) {
    return value.slice(1, -1).trim()
  }
  const firstToken = value.split(/\s+/)[0]
  return firstToken.trim()
}

const resolveKnowledgeIdByImagePath = (imageSrc: string) => {
  const directMatch = imageSrc.match(KNOWLEDGE_IMAGE_PATH_REGEX)
  if (directMatch?.[1]) {
    const fromPath = Number(directMatch[1])
    if (Number.isFinite(fromPath) && fromPath > 0) return fromPath
  }

  try {
    const parsed = new URL(imageSrc, 'http://localhost')
    const fromUrlPath = parsed.pathname.match(KNOWLEDGE_IMAGE_PATH_REGEX)?.[1]
    if (!fromUrlPath) return undefined
    const fromUrl = Number(fromUrlPath)
    return Number.isFinite(fromUrl) && fromUrl > 0 ? fromUrl : undefined
  } catch {
    return undefined
  }
}

const isKnowledgeImagePath = (imageSrc: string) => {
  if (KNOWLEDGE_IMAGE_PATH_REGEX.test(imageSrc)) return true
  try {
    const parsed = new URL(imageSrc, 'http://localhost')
    return KNOWLEDGE_IMAGE_PATH_REGEX.test(parsed.pathname)
  } catch {
    return false
  }
}

const appendImageParamMap = (
  map: KnowledgeChunkImageParamMap,
  rawSrc: string,
  param: KnowledgeChunkImageParam
) => {
  const source = rawSrc.trim()
  if (!source) return
  map[source] = param
  if (source.startsWith('/')) {
    map[source.slice(1)] = param
  } else {
    map[`/${source}`] = param
  }
}

const extractChunkImageParams = (
  text: string,
  context: { spaceId: number; knowledgeId?: number }
): {
  imageParams: KnowledgeChunkImageParam[]
  imageParamMap: KnowledgeChunkImageParamMap
} => {
  if (!text) return { imageParams: [], imageParamMap: {} }

  const imageParamMap: KnowledgeChunkImageParamMap = {}
  const imageParams: KnowledgeChunkImageParam[] = []
  const dedupeMap = new Map<string, KnowledgeChunkImageParam>()

  const matches = text.matchAll(MARKDOWN_IMAGE_REGEX)
  for (const match of matches) {
    const rawSrc = match[1]
    if (!rawSrc) continue
    const originSrc = normalizeImageSource(rawSrc)
    if (!originSrc) continue
    if (!isKnowledgeImagePath(originSrc)) continue

    const knowledge_id =
      resolveKnowledgeIdByImagePath(originSrc) ?? context.knowledgeId
    if (!knowledge_id) continue

    const key = `${context.spaceId}|${knowledge_id}|${originSrc}`
    if (dedupeMap.has(key)) {
      appendImageParamMap(imageParamMap, originSrc, dedupeMap.get(key)!)
      continue
    }

    const imageParam: KnowledgeChunkImageParam = {
      originSrc,
      file_name: originSrc,
      knowledge_id,
      space_id: context.spaceId,
    }

    dedupeMap.set(key, imageParam)
    imageParams.push(imageParam)
    appendImageParamMap(imageParamMap, originSrc, imageParam)
  }

  return { imageParams, imageParamMap }
}

const enhanceChunkWithImageParams = (
  chunk: any,
  context: { spaceId: number; knowledgeId?: number }
) => {
  const { imageParams, imageParamMap } = extractChunkImageParams(
    chunk?.text ?? '',
    context
  )
  return {
    ...chunk,
    imageParams,
    imageParamMap,
  }
}

export const readFileLibDatabase = async (
  { page = 1, pageSize = 20, name = '', type = 0, category_id  }: any,
  spaceId?: number
) => {
  const space_id = ensureSpaceId(spaceId)
  const { data, error } = await knowledgeKnowledgeGetKnowledgeGet({
    page_num: page,
    page_size: pageSize,
    name,
    type,
    space_id,
    category_id: category_id || undefined,
  })
  if (error) throw error
  return normalizePageResult(data)
}

export const copyLibDatabase = async (
  knowledgeId: number,
  spaceId?: number
) => {
  const space_id = ensureSpaceId(spaceId)
  const { data, error } = await knowledgeKnowledgeCopyKnowledgePost({
    knowledge_id: knowledgeId,
    space_id,
  })
  if (error) throw error
  const statusCode = (data as any)?.status_code ?? (data as any)?.statusCode
  const numericStatusCode = Number(statusCode)
  if (
    statusCode !== undefined &&
    statusCode !== null &&
    Number.isFinite(numericStatusCode) &&
    ![0, 200].includes(numericStatusCode)
  ) {
    const errorMessage =
      (data as any)?.status_message ??
      (data as any)?.statusMessage ??
      '复制失败'
    throw new Error(errorMessage)
  }
  return data
}

export const copyQaDatabase = async (knowledgeId: number, spaceId?: number) => {
  const space_id = ensureSpaceId(spaceId)
  const { data, error } = await knowledgeKnowledgeQaCopyPost({
    knowledge_id: knowledgeId,
    space_id,
  })
  if (error) throw error
  const statusCode = (data as any)?.status_code ?? (data as any)?.statusCode
  const numericStatusCode = Number(statusCode)
  if (
    statusCode !== undefined &&
    statusCode !== null &&
    Number.isFinite(numericStatusCode) &&
    ![0, 200].includes(numericStatusCode)
  ) {
    const errorMessage =
      (data as any)?.status_message ??
      (data as any)?.statusMessage ??
      '复制失败'
    throw new Error(errorMessage)
  }
  return data
}

export const readFileByLibDatabase = async (params: any, spaceId?: number) => {
  const space_id = ensureSpaceId(spaceId ?? params.space_id)
  const { id, page = 1, pageSize = 20, name = '', status, file_ids } = params

  let nextStatus = status
  if (Array.isArray(nextStatus)) {
    if (nextStatus.includes(1)) {
      nextStatus = [...nextStatus, 4]
    } else {
      nextStatus = nextStatus.filter((item) => item !== 4)
    }
  }

  const { data, error } = await knowledgeKnowledgeFileListByKnowledgeIdGet(
    Number(id),
    [],
    {
      space_id,
      page_num: page,
      page_size: pageSize,
      file_name: name,
      status: nextStatus === 999 ? undefined : nextStatus,
    }
  )
  if (error) throw error

  const normalized = normalizePageResult(data)
  if (Array.isArray(normalized.data)) {
    normalized.data = normalized.data.map((item: any) => {
      const fileName = item?.file_name ?? item?.fileName ?? item?.name ?? ''
      const fileSize = item?.file_size ?? item?.fileSize ?? item?.size
      const parseType = item?.parse_type ?? item?.parseType
      const splitRule = item?.split_rule ?? item?.splitRule
      const objectName = item?.object_name ?? item?.objectName
      const createTime =
        item?.create_time ?? item?.createdTime ?? item?.createTime
      const updateTime =
        item?.update_time ?? item?.updatedTime ?? item?.updateTime

      return {
        ...item,
        id: item?.id ?? item?.file_id ?? item?.fileId,
        name: item?.name ?? fileName,
        file_name: item?.file_name ?? fileName,
        fileName: item?.fileName ?? fileName,
        file_size: item?.file_size ?? fileSize,
        fileSize: item?.fileSize ?? fileSize,
        size: item?.size ?? fileSize,
        parse_type: item?.parse_type ?? parseType,
        parseType: item?.parseType ?? parseType,
        split_rule: item?.split_rule ?? splitRule,
        splitRule: item?.splitRule ?? splitRule,
        object_name: item?.object_name ?? objectName,
        objectName: item?.objectName ?? objectName,
        create_time: item?.create_time ?? createTime,
        update_time: item?.update_time ?? updateTime,
        createdTime: item?.createdTime ?? createTime,
        updatedTime: item?.updatedTime ?? updateTime,
      }
    })
  }
  if (Array.isArray(file_ids) && file_ids.length) {
    normalized.data = normalized.data.filter((item: any) =>
      file_ids.includes(item.id || item.file_id)
    )
    normalized.total = normalized.data.length
  }
  return normalized
}

export const retryKnowledgeFileApi = async (payload: any, spaceId?: number) => {
  const spaceIdResolved = ensureSpaceId(
    spaceId ?? payload.space_id ?? payload.spaceId
  )
  const normalizeRetryFileObj = (file: any) => {
    const id = Number(file?.id ?? file?.file_id ?? file?.fileId)
    const objectName = file?.object_name ?? file?.objectName ?? ''
    const filePath = file?.file_path ?? file?.filePath ?? objectName ?? ''
    const remark = file?.remark ?? file?.message ?? ''
    const rawSplitRule = file?.split_rule ?? file?.splitRule
    const splitRule =
      rawSplitRule && typeof rawSplitRule !== 'string'
        ? JSON.stringify(rawSplitRule)
        : rawSplitRule

    return {
      id,
      objectName,
      filePath,
      remark,
      splitRule,
    }
  }

  const sourceFiles = payload.file_objs ?? payload.fileObjs ?? []
  const normalizedFiles = (
    Array.isArray(sourceFiles) ? sourceFiles : [sourceFiles]
  )
    .map(normalizeRetryFileObj)
    .filter((item) => Number.isFinite(item.id) && item.id > 0)

  const { error, data } = await knowledgeKnowledgeRetryPost({
    spaceId: spaceIdResolved,
    knowledgeId: Number(payload.knowledge_id ?? payload.knowledgeId),
    fileObjs: normalizedFiles,
  })
  if (error) throw error
  return data ?? payload
}

export const uploadFileApi = async ({
  fileKey,
  file,
  onProgress,
  onFinish,
  onFail,
  onAbort,
}: {
  fileKey: string
  file: File
  onProgress?: (progressEvent: number) => void
  onFail?: (error: any) => void
  onFinish?: (response: any) => void
  onAbort?: (abortCtlr: any) => void
}) => {
  const abortCtlr = new AbortController()
  onAbort?.(abortCtlr)

  try {
    const { data, error } = await knowledgeKnowledgeUploadPost(
      { file: file as unknown as string },
      {
        headers: { 'Content-Type': 'multipart/form-data;charset=utf-8' },
        onUploadProgress: (progressEvent) => {
          const { loaded, total } = progressEvent
          const progress = total ? Math.min(99.99, (loaded * 100) / total) : 0
          onProgress?.(progress)
        },
        signal: abortCtlr.signal,
      }
    )
    console.log('data', data)
    if (error) {
      onFail?.(error)
      return
    }

    onFinish?.(data)
  } catch (error: any) {
    if (error?.code !== 'ERR_CANCELED') {
      onFail?.(error)
    }
  } finally {
    onAbort?.(null)
  }
}

export const downloadKnowledgeFileBlob = async (fileName: string) => {
  if (!fileName) {
    throw new Error('file_name is required')
  }
  const { data, error } = await knowledgeKnowledgeDownloadPost(
    { file_name: fileName },
    { responseType: 'blob' }
  )
  if (error) throw error
  return data as Blob
}

export const downloadKnowledgeChunkImageBlob = async (params: {
  space_id: number
  knowledge_id: number
  file_name: string
}) => {
  const { data, error } = await knowledgeKnowledgeAtaiDownloadPost(params, {
    responseType: 'blob',
  })
  if (error) throw error
  return data as Blob
}

export const subUploadLibFile = async (payload: any, spaceId?: number) => {
  const body = normalizeProcessPayload(payload, spaceId)
  const { data, error } = await knowledgeKnowledgeProcessPost(body)
  if (error) throw error
  return data
}

export const rebUploadFile = async (
  payload: any,
  spaceId?: number
): Promise<any> => {
  const spaceIdResolved = ensureSpaceId(
    spaceId ?? payload?.space_id ?? payload?.spaceId
  )
  const knowledgeId = Number(payload?.knowledge_id ?? payload?.knowledgeId)
  const kbFileId = Number(
    payload?.kb_file_id ??
      payload?.kbFileId ??
      payload?.file_id ??
      payload?.fileId
  )
  const body = {
    knowledgeId,
    spaceId: spaceIdResolved,
    separator: payload?.separator,
    separatorRule: payload?.separator_rule ?? payload?.separatorRule,
    chunkSize: payload?.chunk_size ?? payload?.chunkSize,
    chunkOverlap: payload?.chunk_overlap ?? payload?.chunkOverlap,
    retainImages: toFlag(payload?.retain_images ?? payload?.retainImages),
    forceOcr: toFlag(payload?.force_ocr ?? payload?.forceOcr),
    enableFormula: toFlag(payload?.enable_formula ?? payload?.enableFormula),
    filterPageHeaderFooter: toFlag(
      payload?.filter_page_header_footer ??
        payload?.fileter_page_header_footer ??
        payload?.filterPageHeaderFooter
    ),
    excelRule: payload?.excel_rule ?? payload?.excelRule,
    cache: payload?.cache,
    kbFileId,
  }
  const { data, error } = await knowledgeKnowledgeProcessRebuildPost(
    body as any
  )
  if (error) throw error
  return data ?? payload
}

export const previewFileSplitApi = (
  payload: Record<string, any>,
  onEvent: (eventType: string, payload: any) => void,
  options: { pollInterval?: number } = {}
) => {
  const requestSpaceId = ensureSpaceId(payload.space_id ?? payload.spaceId)
  const requestKnowledgeIdRaw = Number(
    payload.knowledge_id ?? payload.knowledgeId
  )
  const requestKnowledgeId =
    Number.isFinite(requestKnowledgeIdRaw) && requestKnowledgeIdRaw > 0
      ? requestKnowledgeIdRaw
      : undefined
  const createController = new AbortController()
  const pollingController = new AbortController()
  const pollInterval = Math.max(1000, options.pollInterval || 2000)
  let pollTimer: ReturnType<typeof setTimeout> | null = null
  let isFinished = false

  const clear = () => {
    if (pollTimer) {
      clearTimeout(pollTimer)
      pollTimer = null
    }
    createController.abort()
    pollingController.abort()
  }

  const emitError = (payload: any) => {
    onEvent('error', {
      code: payload?.code || 10952,
      message: payload?.message || '文档解析失败',
    })
  }

  const pollStatus = async (previewFileId: string) => {
    if (isFinished) return
    const { data, error } = await knowledgeKnowledgePreviewStatusGet(
      { preview_file_id: previewFileId },
      { signal: pollingController.signal }
    )

    if (error) {
      if (error?.code === 'ERR_CANCELED') return
      isFinished = true
      emitError(error)
      return
    }

    const result: any = data
    const status: string = result?.status
    const responsePayload = result?.data

    if (!status || typeof status !== 'string') {
      isFinished = true
      emitError({ message: '轮询响应格式异常' })
      return
    }

    switch (status) {
      case 'processing':
        onEvent('processing', responsePayload || {})
        if (!isFinished) {
          pollTimer = setTimeout(() => pollStatus(previewFileId), pollInterval)
        }
        break
      case 'completed': {
        const completedPayload = responsePayload || {}
        const enhancedPayload = {
          ...completedPayload,
          chunks: Array.isArray(completedPayload?.chunks)
            ? completedPayload.chunks.map((chunk: any) =>
                enhanceChunkWithImageParams(chunk, {
                  spaceId: requestSpaceId,
                  knowledgeId: requestKnowledgeId,
                })
              )
            : completedPayload?.chunks,
        }
        isFinished = true
        onEvent('completed', enhancedPayload)
        onEvent('closed', { message: '轮询完成' })
        break
      }
      case 'error':
        isFinished = true
        emitError({
          ...(responsePayload || {}),
          code: result?.code,
          message: result?.message,
        })
        break
      case 'canceled':
        isFinished = true
        onEvent('canceled', responsePayload || {})
        break
      default:
        isFinished = true
        emitError({ message: result?.message || `未知状态: ${status}` })
    }
  }

  knowledgeKnowledgePreviewFileChunkPost(normalizeProcessPayload(payload), {
    signal: createController.signal,
  })
    .then(({ data, error }) => {
      if (error || isFinished) {
        if (error && error?.code !== 'ERR_CANCELED') emitError(error)
        return
      }

      const responseData: any = data
      const previewFileId =
        typeof responseData === 'string'
          ? responseData
          : typeof responseData?.data === 'string'
            ? responseData.data
            : responseData?.preview_file_id ||
              responseData?.previewFileId ||
              responseData?.previewFileID ||
              responseData?.id ||
              responseData?.data?.preview_file_id ||
              responseData?.data?.previewFileId ||
              responseData?.data?.previewFileID ||
              responseData?.data?.id

      if (!previewFileId) {
        isFinished = true
        emitError({
          message: '任务创建失败：响应中缺少任务ID，请检查后端接口返回格式',
        })
        return
      }

      pollStatus(previewFileId)
    })
    .catch((err) => {
      if (err?.code === 'ERR_CANCELED') return
      isFinished = true
      emitError({ message: '文档解析失败' })
    })

  return () => {
    isFinished = true
    clear()
  }
}

export const getKnowledgeChunkApi = async (params: any, spaceId?: number) => {
  const space_id = ensureSpaceId(spaceId ?? params.space_id)
  const requestKnowledgeIdRaw = Number(
    params.knowledge_id ?? params.knowledgeId
  )
  const requestKnowledgeId =
    Number.isFinite(requestKnowledgeIdRaw) && requestKnowledgeIdRaw > 0
      ? requestKnowledgeIdRaw
      : undefined
  const singleFileId = params.file_id ?? params.fileId
  const normalizeFileIds = (value: any) => {
    if (Array.isArray(value)) {
      const normalized = value
        .map((item) => Number(item))
        .filter((item) => Number.isFinite(item) && item > 0)
      return normalized.length ? normalized : undefined
    }
    if (value === undefined || value === null) return undefined
    if (typeof value === 'string' && value.trim() === '') return undefined
    const numeric = Number(value)
    return Number.isFinite(numeric) && numeric > 0 ? [numeric] : undefined
  }
  const fileIds =
    normalizeFileIds(params.file_ids) ??
    normalizeFileIds(params.fileIds) ??
    normalizeFileIds(singleFileId)
  const serializeRepeatParams = (requestParams: Record<string, any>) => {
    const searchParams = new URLSearchParams()
    Object.entries(requestParams).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return
      if (Array.isArray(value)) {
        value.forEach((item) => {
          if (item === undefined || item === null || item === '') return
          searchParams.append(key, String(item))
        })
        return
      }
      searchParams.append(key, String(value))
    })
    return searchParams.toString()
  }
  const { data, error } = await knowledgeKnowledgeGetKnowledgeChunkGet({
    space_id,
    knowledge_id: params.knowledge_id ?? params.knowledgeId,
    file_ids: fileIds,
    keyword: params.keyword,
    page: params.page ?? params.page_num ?? params.current,
    limit: params.limit ?? params.page_size ?? params.pageSize ?? params.size,
  } as any, {
    paramsSerializer: {
      serialize: serializeRepeatParams,
    },
  })
  if (error) throw error
  const normalizedData = normalizePageResult(data)
  const chunkList = Array.isArray(normalizedData.data)
    ? normalizedData.data
    : []
  return {
    ...normalizedData,
    data: chunkList.map((chunk: any) =>
      enhanceChunkWithImageParams(chunk, {
        spaceId: space_id,
        knowledgeId: requestKnowledgeId,
      })
    ),
  }
}

export const delChunkApi = async (payload: any, spaceId?: number) => {
  const space_id = ensureSpaceId(spaceId ?? payload.space_id)
  const { error } = await knowledgeKnowledgeDeleteKnowledgeChunkPost({
    space_id,
    knowledge_id: payload.knowledge_id ?? payload.knowledgeId,
    file_id: payload.file_id ?? payload.fileId,
    chunk_index: payload.chunk_index ?? payload.chunkIndex,
  })
  if (error) throw error
}

export const delChunkInPreviewApi = async (payload: any, spaceId?: number) => {
  const spaceIdResolved = ensureSpaceId(spaceId ?? payload.space_id)
  const { error } = await knowledgeKnowledgeDeletePreviewFileChunkPost({
    spaceId: spaceIdResolved,
    knowledgeId: payload.knowledge_id ?? payload.knowledgeId,
    filePath: payload.file_path ?? payload.filePath,
    text: payload.text,
    chunkIndex: payload.chunk_index ?? payload.chunkIndex,
    bbox: payload.bbox,
  } as any)
  if (error) throw error
}

export const updatePreviewChunkApi = async (payload: any, spaceId?: number) => {
  const spaceIdResolved = ensureSpaceId(spaceId ?? payload.space_id)
  const { error } = await knowledgeKnowledgeUpdatePreviewFileChunkPost({
    spaceId: spaceIdResolved,
    knowledgeId: payload.knowledge_id ?? payload.knowledgeId,
    filePath: payload.file_path ?? payload.filePath,
    text: payload.text,
    chunkIndex: payload.chunk_index ?? payload.chunkIndex,
    bbox: payload.bbox,
  } as any)
  if (error) throw error
}

export const updateChunkApi = async (payload: any, spaceId?: number) => {
  const space_id = ensureSpaceId(spaceId ?? payload.space_id)
  const { error } = await knowledgeKnowledgeUpdateKnowledgeChunkPost({
    space_id,
    knowledge_id: payload.knowledge_id ?? payload.knowledgeId,
    file_id: payload.file_id ?? payload.fileId,
    chunk_index: payload.chunk_index ?? payload.chunkIndex,
    text: payload.text,
  })
  if (error) throw error
}

export const createFileLib = async (payload: any, spaceId?: number) => {
  const spaceIdResolved = ensureSpaceId(spaceId ?? payload.space_id)
  const { data, error } = await knowledgeKnowledgeCreatePost({
    name: payload.name,
    description: payload.description,
    categoryId: payload.categoryId ?? payload.category_id,
    model: payload.model ?? payload.model_id ?? payload.modelId,
    modelType: payload.model_type ?? payload.modelType,
    type: payload.type ?? 0,
    spaceId: spaceIdResolved,
  } as any)
  if (error) throw error
  return data ?? payload
}

export const updateKnowledge = async (payload: any, spaceId?: number) => {
  const spaceIdResolved = ensureSpaceId(spaceId ?? payload.space_id)
  const { data, error } = await knowledgeKnowledgeUpdateKnowledgePost({
    spaceId: spaceIdResolved,
    knowledgeId: payload.knowledge_id ?? payload.knowledgeId,
    name: payload.knowledge_name ?? payload.name,
    description: payload.description,
    categoryId: payload.categoryId ?? payload.category_id,
  } as any)
  if (error) throw error
  return data ?? payload
}

export const updateKnowledgeApi = async (payload: any, spaceId?: number) => {
  return updateKnowledge(payload, spaceId)
}

export const deleteFileLib = async (knowledgeId: number, spaceId?: number) => {
  const space_id = ensureSpaceId(spaceId)
  const { error } = await knowledgeKnowledgeDeleteKnowledgePost({
    space_id,
    knowledge_id: knowledgeId,
  })
  if (error) throw error
}

export const deleteFile = async (
  payload: { file_id: number; knowledge_id: number },
  spaceId?: number
) => {
  const space_id = ensureSpaceId(spaceId)
  const { error } = await knowledgeKnowledgeDeleteKnowledgeFilePost({
    space_id,
    knowledge_id: payload.knowledge_id,
    file_id: payload.file_id,
  })
  if (error) throw error
}

export const getKnowledgeDetailApi = async (
  knowledgeIds: number[],
  spaceId?: number
) => {
  const space_id = ensureSpaceId(spaceId)
  const serializeRepeatParams = (params: Record<string, any>) => {
    const searchParams = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return
      if (Array.isArray(value)) {
        value.forEach((item) => {
          if (item === undefined || item === null || item === '') return
          searchParams.append(key, String(item))
        })
        return
      }
      searchParams.append(key, String(value))
    })
    return searchParams.toString()
  }
  const { data, error } = await knowledgeKnowledgeInfoGet(
    {
      space_id,
      knowledge_id: knowledgeIds,
    },
    {
      paramsSerializer: {
        serialize: serializeRepeatParams,
      },
    }
  )
  if (error) throw error
  return data ?? []
}

export const getKnowledgeModelConfig = async () => {
  const { data, error } = await configGetKnowledgeLlmGet()
  if (error) throw error
  return {
    embedding_model_id: (data as any)?.embeddingModelId,
    ...data,
  }
}

export const getLlmDefaultModel = async () => {
  const { data, error } = await configGetWorkflowLlmGet()
  if (error) throw error
  return { model_id: (data as any)?.modelId, ...data }
}

export const getFilePathApi = async (file_id: number, spaceId?: number) => {
  const space_id = ensureSpaceId(spaceId)
  const { data, error } = await knowledgeKnowledgeFileShareGet({
    space_id,
    file_id,
  })
  if (error) throw error
  return data
}

export const getFileBboxApi = async (file_id: number, spaceId?: number) => {
  const space_id = ensureSpaceId(spaceId)
  const { data, error } = await knowledgeKnowledgeFileBboxGet({
    space_id,
    file_id,
  })
  if (error) throw error
  return data
}

export const getQaList = async (
  qaKnowledgeId: string,
  payload: any,
  spaceId?: number
) => {
  const space_id = ensureSpaceId(spaceId)
  const { data, error } = await knowledgeKnowledgeQaFileListByQaKnowledgeIdGet(
    qaKnowledgeId,
    {
      space_id,
      knowledge_id: Number(qaKnowledgeId),
      page_num: payload.page,
      page_size: payload.pageSize,
      keyword: payload.keyword,
    }
  )
  if (error) throw error
  return normalizePageResult(data)
}

export const knowledgeInfo = async (id: number, spaceId?: number) => {
  const space_id = ensureSpaceId(spaceId)
  const { data, error } = await knowledgeKnowledgeInfoGet({
    space_id,
    knowledge_id: [id],
  })
  if (error) throw error
  return data
}

export const getQaDetail = async (id: number, spaceId?: number) => {
  const space_id = ensureSpaceId(spaceId)
  const { data, error } = await knowledgeKnowledgeQaDetailGet({
    space_id,
    qa_knowledge_id: id,
  })
  if (error) throw error
  return data
}

export const updateQaStatus = async (
  id: number,
  status: number,
  spaceId?: number
) => {
  const space_id = ensureSpaceId(spaceId)
  const { error } = await knowledgeKnowledgeQaStatusSwitchPost({
    qa_knowledge_id: id,
    status,
    space_id,
  })
  if (error) throw error
}

export const updateQa = async (id: number, payload: any, spaceId?: number) => {
  const spaceIdResolved = ensureSpaceId(spaceId)
  const { data, error } = await knowledgeKnowledgeQaAddPost({
    id: id || undefined,
    knowledgeId: payload.knowledge_id ?? payload.knowledgeId,
    spaceId: spaceIdResolved,
    questions: payload.questions,
    answers: payload.answers,
    source: payload.source,
    status: payload.status,
    userId: payload.userId,
    extraMeta: payload.extraMeta,
  })
  if (error) throw error
  return data
}

export const deleteQa = async (ids: number[], spaceId?: number) => {
  const space_id = ensureSpaceId(spaceId)
  const { error } = await knowledgeKnowledgeQaDeletePost({
    qa_knowledge_ids: ids,
    space_id,
  })
  if (error) throw error
}

export const generateSimilarQa = async (question: string, answer?: string) => {
  const { data, error } = await knowledgeKnowledgeQaAutoQuestionPost({
    ori_question: question,
    answer,
    number: 3,
  })
  if (error) throw error
  return data
}

export const getQaFile = async (
  knowledgeId: number,
  qaKnowledgeIds?: number[],
  spaceId?: number
) => {
  const space_id = ensureSpaceId(spaceId)
  const exportPayload: {
    knowledgeId: number
    spaceId: number
    qaKnowledgeIds?: number[]
  } = {
    knowledgeId,
    spaceId: space_id,
  }

  if (qaKnowledgeIds?.length) {
    exportPayload.qaKnowledgeIds = qaKnowledgeIds
  }

  const { data, error } = await knowledgeKnowledgeQaExportByKnowledgeIdPost(
    String(knowledgeId),
    exportPayload,
    { responseType: 'blob' }
  )
  if (error) throw error
  return data
}

export const getQaFilePreview = async (
  knowledgeId: number,
  params: any,
  spaceId?: number
) => {
  const space_id = ensureSpaceId(spaceId)
  const { data, error } = await knowledgeKnowledgeQaPreviewByQaKnowledgeIdPost(
    knowledgeId,
    {
      space_id,
      file_url: params.url,
      size: params.size,
      offset: params.offset,
    }
  )
  if (error) throw error
  return data
}

export const postImportQaFile = async (
  knowledgeId: number,
  params: { fileList: string[] },
  spaceId?: number
) => {
  const space_id = ensureSpaceId(spaceId)
  const { data, error } = await knowledgeKnowledgeQaImportByQaKnowledgeIdPost(
    knowledgeId,
    {
      space_id,
      file_list: params.fileList,
    }
  )
  if (error) throw error
  return data
}

export const getQaExportTemplate = async () => {
  const { data, error } = await knowledgeKnowledgeQaExportTemplateGet({
    responseType: 'blob',
  })
  if (error) throw error
  return data
}

export const createWorkflowApi = async (
  name: string,
  desc: string,
  logo: string,
  flow: any,
  spaceId?: number
) => {
  const space_id = ensureSpaceId(spaceId)
  const { data, error } = await workflowCreatePost(
    {
      name,
      description: desc,
      logo,
      data: flow?.data ?? flow,
    },
    { space_id }
  )
  if (error) throw error
  return data
}

export const uploadFile = async (
  url: string,
  formData: FormData,
  config?: any
) => {
  return axiosInstance.post(url, formData, config)
}
