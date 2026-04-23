import type { ReactNode } from 'react'

export type ConfigurableParam = {
  param_name: string
  param_type: 'string' | 'int' | 'boolean'
  label: string
  default_value?: string | number | boolean
  description?: string
  required: boolean
  valid_values?: string[]
  is_password?: boolean
  disabled?: boolean
}

export type DBTypeConfig = {
  id: string
  name: string
  icon: ReactNode
  desc: string
  isRecommended?: boolean
  parameters: ConfigurableParam[]
}

export * from './annotation'
export * from './open-settings'
