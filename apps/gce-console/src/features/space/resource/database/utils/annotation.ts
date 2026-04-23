import type {
  DatabaseAnnotationFilterState,
  DatabaseAnnotationTableItem,
} from '../types/annotation'

export const createDefaultAnnotationFilters =
  (): DatabaseAnnotationFilterState => ({
    keyword: '',
    openQuery: 'all',
    sensitive: 'all',
    required: 'all',
  })

export const getAnnotatedTableCount = (tables: DatabaseAnnotationTableItem[]) =>
  tables.filter((table) => table.managedViewCount > 0).length

export const cloneAnnotationTables = (tables: DatabaseAnnotationTableItem[]) =>
  structuredClone(tables)
