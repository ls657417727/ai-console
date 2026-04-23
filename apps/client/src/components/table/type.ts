import type React from 'react'

export interface TableColumn<T> {
  key: string
  title: string | React.ReactNode
  dataIndex: keyof T | 'op' | 'operate' | 'index'
  type?: string
  icons?: React.ReactNode
  className?: string
  /**宽度/最大宽度,默认300px宽度 */
  width?: string | number
  maxWidth?: string | number
  /**最小宽度 */
  minWidth?: string | number
  sortable?: boolean
  render?: (value?: any, record?: T, index?: number) => React.ReactNode
  align?: 'center' | 'left' | 'right'
  format?: Function
  fixed?: 'right' | 'left' //列固定
}

export interface DataTableProps<T extends Record<string, any>> {
  data: T[]
  columns: TableColumn<T>[]
  loading?: boolean
  pagination?: {
    current: number
    pageSize: number
    total: number
    onChange: (page: number, pageSize: number) => void
  }
  textAlign?: 'left' | 'center' | 'right'
  headerTextAlign?: 'left' | 'center' | 'right' // New prop for header and cell text alignment
  rowKey?: string | 'id'
  emptyText?: React.ReactNode
  className?: string
  boxClassName?: string
  height?: string
  opWidth?: number
  /**多选配置 */
  rowSelection?:null | boolean | {
    /**选中的keys，作为回显,有该变量控制选中，表格内部数据变化不清除选中，由外部控制 */
    selectKeys?: number[] | string[];
    /**禁用,方法,返回true禁用  */
    disabledFn?: (record: T) => boolean;
    onRowSelectionChange?: (selectedRows: T[]) => void;
  }
  treeTable?: boolean
  defaultExpandAll?: boolean
  onRowSelectionChange?: (selectedRows: T[]) => void
  onRowClick?: (record: T, event: React.MouseEvent) => void
  showJumpInput?: boolean
}

export interface SortState {
  key: string
  direction: 'asc' | 'desc'
}
