import { type LinkProps } from '@tanstack/react-router'

type User = {
  name: string
  email: string
  avatar: string
}

type Team = {
  name: string
  logo: React.ElementType
  plan: string
}

type BaseNavItem = {
  name?: string
  badge?: string
  icon?: React.ElementType
}

type NavLink = BaseNavItem & {
  link_url: LinkProps['to'] | (string & {})
  children?: never
  show?: boolean
}

type NavCollapsible = BaseNavItem & {
  children: (BaseNavItem & { link_url: LinkProps['to'] | (string & {}) })[]
  link_url?: never
}

type NavItem = NavCollapsible | NavLink

type NavGroup = {
  name?: string
  children: NavItem[]
}

type SidebarData = {
  user: User
  children: Team[]
  navGroups: NavGroup[]
}

export type { SidebarData, NavGroup, NavItem, NavCollapsible, NavLink }
