import type {
  FineTuneModelPageVO,
  ModelPageFineTuneGetParams,
  ModelPageUploadGetParams,
  UploadModelPageVO,
} from '@/servers'

export type ModelStatusSearchValue = string | number | undefined

export type ModelListSearchParamsBase = {
  name?: string
  status?: ModelStatusSearchValue
  baseModelId?: string | number
}

export type FineTuneModelSearchParams = ModelPageFineTuneGetParams &
  ModelListSearchParamsBase & {
    status?: ModelStatusSearchValue
  }

export type UploadModelSearchParams = ModelPageUploadGetParams &
  ModelListSearchParamsBase & {
    status?: ModelStatusSearchValue
  }

export type ModelStatusDictMapItem = {
  label?: string
  value?: string
}

export type ModelStatusDictMap = Record<string | number, ModelStatusDictMapItem>

export type ModelBaseOption = {
  label: string
  value: string
}

export type ModelListBaseItem = {
  id?: string
  name?: string
  baseModelName?: string
  status?: number
  type?: number
  updateTime?: string
}

export type FineTuneModelItem = FineTuneModelPageVO & ModelListBaseItem
export type UploadModelItem = UploadModelPageVO & ModelListBaseItem
