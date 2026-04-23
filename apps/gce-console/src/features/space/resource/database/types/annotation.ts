export type AnnotationTabKey = 'properties' | 'fields'

export interface DatabaseAnnotationFieldItem {
  id: string
  name: string
  type: string
  description: string
  annotatedDescription: string
  required: boolean
  sensitive: boolean
  openQuery: boolean
}

export interface DatabaseAnnotationViewItem {
  id: string
  name: string
  key: string
  description: string
  originalTableName: string
  originalDescription: string
  originalViewName: string
  annotatedName: string
  annotatedDescription: string
  exampleQuestions: string[]
  fields: DatabaseAnnotationFieldItem[]
  protectedDelete?: boolean
}

export interface DatabaseAnnotationTableItem {
  id: string
  code: string
  name: string
  description: string
  selected: boolean
  managedViewCount: number
  views: DatabaseAnnotationViewItem[]
}

export interface DatabaseAnnotationFilterState {
  keyword: string
  openQuery: 'all' | 'open' | 'closed'
  sensitive: 'all' | 'yes' | 'no'
  required: 'all' | 'yes' | 'no'
}
