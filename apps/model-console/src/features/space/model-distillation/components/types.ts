import type {
  DistillationTaskPageGetParams,
  DistillationTaskPageVO,
} from '@/servers'

export type DistillationTaskSearchValue = string | number | undefined

export type DistillationTaskSearchParams = DistillationTaskPageGetParams & {
  taskName?: string
  teacherModelId?: string
  studentModelId?: string
  taskStatus?: DistillationTaskSearchValue
}

export type ModelOption = {
  label: string
  value: string
}

export type DistillationTaskItem = DistillationTaskPageVO & {
  id?: string
  taskName?: string
  datasetName?: string
  datasetFileBytes?: number
  taskStatus?: number
  teacherModelName?: string
  studentModelName?: string
  createTime?: string
}
