import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from '@tanstack/react-router'
import { ChevronRight, icons as LucideIcons, type LucideIcon } from 'lucide-react'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Badge
} from '@gce/ui'
import SvgIcon from '../common/svg-icon'
import type { SysMenuTreeVO } from '@/servers'
import { cn, getMenuLabel, getMenuMeta } from '@/lib/utils'
import { matchAllowedPath, normalizePath } from '@/lib/path-match'

type MenuTreeNode = Omit<SysMenuTreeVO, 'children'> & { children?: MenuTreeNode[]; badge?: string }

export function NavGroup(node: MenuTreeNode) {
  // console.log('node', node)
  const { state, isMobile } = useSidebar()
  const { t } = useTranslation()
  const href = useLocation({ select: (location) => location.href })
  const menuChildren = (node.children || []) as MenuTreeNode[]
  const { hideMenu: parentHide, localIconName: parentLocalIconName } = getMenuMeta(node)
  const isSpace = node.code === 'ai-client-pc'
  const nodeLabel = getMenuLabel(node, t)
  const [open, setOpen] = useState(true)
  const IconComp = resolveIcon(node.iconUrl)
  // console.log('menuChildren', menuChildren)
  return (
    (!parentHide || isSpace) && menuChildren.length > 0 &&
    <Collapsible
      asChild
      open={open}
      onOpenChange={setOpen}
      className='group/sidebar-group select-none'
    >
      <SidebarGroup className=''>
        {(nodeLabel && !isSpace) && (
          <CollapsibleTrigger asChild>
            <SidebarGroupLabel className={cn('text-xs text-text-regular transition-all duration-200 ease-in-out flex items-center justify-between gap-2 pe-1 cursor-pointer')}>
              <div className='flex items-center gap-2'>
                {renderMenuIcon(parentLocalIconName, IconComp, node.iconUrl)}
                <span className='truncate'>{nodeLabel}</span>
              </div>
              <ChevronRight className='size-4 shrink-0 transition-transform duration-200 group-data-[state=open]/sidebar-group:rotate-90' />
            </SidebarGroupLabel>
          </CollapsibleTrigger>
        )}
        <CollapsibleContent className='CollapsibleContent  transition-all'>
          <SidebarMenu>

            {menuChildren.map((item: MenuTreeNode) => {
              const { hideMenu, activeMenu } = getMenuMeta(item)
              const key = item.id || item.linkUrl || item.name
              if (hideMenu || !key) return null
              if (!item.children || item.children.length <= 0) {
                return <SidebarMenuLink key={key} item={item} href={href} activePath={activeMenu} />
              }

              if (state === 'collapsed' && !isMobile) {
                return (
                  <SidebarMenuCollapsedDropdown key={key} item={item} href={href} activePath={activeMenu} />
                )
              }

              return <SidebarMenuCollapsible key={key} item={item} href={href} activePath={activeMenu} />
            })}
          </SidebarMenu>
        </CollapsibleContent>
      </SidebarGroup>
    </Collapsible>
  )
}

function NavBadge({ children }: { children: ReactNode }) {
  return <Badge className='rounded-full px-1 py-0 text-xs'>{children}</Badge>
}

function SidebarMenuLink({
  item,
  href,
  activePath,
}: {
  item: MenuTreeNode
  href: string
  activePath?: string
}) {
  const { setOpenMobile, state } = useSidebar()
  const { t } = useTranslation()
  const { localIconName } = getMenuMeta(item)
  const targetPath = activePath || item.linkUrl || '/'
  const IconComp = resolveIcon(item.iconUrl)
  const label = getMenuLabel(item, t)
  const isCollapsed = state === 'collapsed'
  return (
    <SidebarMenuItem >
      <SidebarMenuButton
        asChild
        isActive={checkIsActive(href, item, true, activePath)}
        className='[--menu-icon-color:var(--text-regular)] hover:[--menu-icon-color:currentColor] data-[active=true]:[--menu-icon-color:currentColor]'
        tooltip={label || undefined}
      >
        <Link className='px-4 py-3 h-9!' to={targetPath} onClick={() => setOpenMobile(false)}>
          {renderMenuIcon(localIconName, IconComp, item.iconUrl)}
          {!isCollapsed && <span className='text-sm'>{label}</span>}
          {/* <span className='text-sm'>{label}</span> */}
          {item.badge && <NavBadge>{item.badge}</NavBadge>}
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

function SidebarMenuCollapsible({
  item,
  href,
  activePath,
}: {
  item: MenuTreeNode
  href: string
  activePath?: string
}) {
  const { setOpenMobile } = useSidebar()
  const { t } = useTranslation()
  const { localIconName } = getMenuMeta(item)
  const IconComp = resolveIcon(item.iconUrl)
  const label = getMenuLabel(item, t)

  return (
    <Collapsible
      asChild
      defaultOpen={checkIsActive(href, item, true, activePath)}
      className='group/collapsible'
    >
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton
            tooltip={label || undefined}
            className='h-9! px-4 py-3 !flex-nowrap whitespace-nowrap overflow-hidden [--menu-icon-color:var(--text-regular)] hover:[--menu-icon-color:currentColor] data-[active=true]:[--menu-icon-color:currentColor]'
          >
            {renderMenuIcon(localIconName, IconComp, item.iconUrl)}

            <span className="flex-1 truncate min-w-0 text-left">
              {label}
            </span>

            {item.badge && <NavBadge>{item.badge}</NavBadge>}

            <ChevronRight className='ms-auto shrink-0 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90' />
          </SidebarMenuButton>
        </CollapsibleTrigger>

        <CollapsibleContent className='CollapsibleContent transition-all'>
          <SidebarMenuSub>
            {item.children?.map((subItem) => {
              const SubIcon = resolveIcon(subItem.iconUrl)
              const { hideMenu, activeMenu, localIconName: subLocalIconName } = getMenuMeta(subItem)
              if (hideMenu) return null
              return (
                <SidebarMenuSubItem key={subItem.id || subItem.name}>
                  <SidebarMenuSubButton
                    asChild
                    isActive={checkIsActive(href, subItem, true, activeMenu)}
                    className="!flex-nowrap whitespace-nowrap overflow-hidden [--menu-icon-color:var(--text-regular)] hover:[--menu-icon-color:currentColor] data-[active=true]:[--menu-icon-color:currentColor]"
                  >
                    <Link
                      to={activeMenu || subItem.linkUrl || '/'}
                      onClick={() => setOpenMobile(false)}
                      className="flex items-center w-full min-w-0 gap-2"
                    >
                      {renderMenuIcon(subLocalIconName, SubIcon, subItem.iconUrl)}

                      <span className="flex-1 truncate min-w-0">
                        {getMenuLabel(subItem, t)}
                      </span>

                      {subItem.badge && (
                        <NavBadge>{subItem.badge}</NavBadge>
                      )}
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              )
            })}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  )
}

function SidebarMenuCollapsedDropdown({
  item,
  href,
  activePath,
}: {
  item: MenuTreeNode
  href: string
  activePath?: string
}) {
  const { t } = useTranslation()
  const { localIconName } = getMenuMeta(item)
  const IconComp = resolveIcon(item.iconUrl)
  const label = getMenuLabel(item, t)
  return (
    <SidebarMenuItem>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <SidebarMenuButton
            tooltip={label || undefined}
            isActive={checkIsActive(href, item, false, activePath)}
            className='h-9! px-4 py-3 [--menu-icon-color:var(--text-regular)] hover:[--menu-icon-color:currentColor] data-[active=true]:[--menu-icon-color:currentColor]'
          >
            {renderMenuIcon(localIconName, IconComp, item.iconUrl)}
            <span>{label}</span>
            {item.badge && <NavBadge>{item.badge}</NavBadge>}
            <ChevronRight className='ms-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90' />
          </SidebarMenuButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent side='right' align='start' sideOffset={4}>
          <DropdownMenuLabel>
            {label} {item.badge ? `(${item.badge})` : ''}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {item.children?.map((sub) => {
            const SubIcon = resolveIcon(sub.iconUrl)
            const { hideMenu, activeMenu, localIconName: subLocalIconName } = getMenuMeta(sub)
            if (hideMenu) return null
            return (
              <DropdownMenuItem key={`${sub.name}-${sub.linkUrl}`} asChild>
                <Link
                  to={activeMenu || sub.linkUrl || '/'}
                  className={cn(
                    '[--menu-icon-color:var(--text-regular)] hover:[--menu-icon-color:currentColor]',
                    checkIsActive(href, sub, false, activeMenu) && 'bg-secondary text-layout [--menu-icon-color:currentColor]'
                  )}
                >
                  {renderMenuIcon(subLocalIconName, SubIcon, sub.iconUrl)}
                  <span className='max-w-52 text-wrap'>{sub.name}</span>
                  {sub.badge && (
                    <span className='ms-auto text-xs'>{sub.badge}</span>
                  )}
                </Link>
              </DropdownMenuItem>
            )
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  )
}

function checkIsActive(href: string, item: MenuTreeNode, mainNav = false, activePath?: string) {
  const pureHref = href.split('?')[0] // 当前浏览器或 activeUrl 指定的路径
  const pureItemUrl = (activePath || item.linkUrl || '').split('?')[0] // 菜单配置的路径
  const pureHrefList = pureHref.split('/')
  const normalizedHref = normalizePath(pureHref)
  const isPathMatch = (path?: string) => {
    if (!path) return false
    const normalized = normalizePath(path)
    if (matchAllowedPath(normalizedHref, normalized)) return true
    return normalized !== '/' && !normalized.endsWith('/*') && normalizedHref.startsWith(`${normalized}/`)
  }
  const canMatchItem = isPathMatch(pureItemUrl)
  const canMatchChild = !!item?.children?.some((child) => {
    const childUrl = (child.linkUrl || '').split('?')[0]
    return childUrl && isPathMatch(childUrl)
  })
  return (
    canMatchItem ||
    href === (activePath || item.linkUrl) || // /endpint?search=param
    pureHref === pureItemUrl || // endpoint
    canMatchChild || // if child nav is active
    (mainNav &&
      !!pureItemUrl &&
      pureHrefList[1] !== '' &&
      pureHref === pureItemUrl + '/' + pureHrefList[pureHrefList.length - 1])
  )
}

function resolveIcon(iconName?: string): LucideIcon | null {
  if (!iconName) return null
  const IconComp = LucideIcons?.[iconName as keyof typeof LucideIcons] as LucideIcon | undefined
  return IconComp || null
}

function renderMenuIcon(localIconName?: string, IconComp?: LucideIcon | null, iconName?: string) {
  const iconClassName = 'size-4! shrink-0 text-[var(--menu-icon-color,var(--text-regular))]'
  if (localIconName) {
    return <SvgIcon className={iconClassName} name={localIconName} />
  }
  if (IconComp) {
    return <IconComp className={iconClassName} />
  }
  if (iconName) {
    return <SvgIcon className={iconClassName} name={iconName} />
  }
  return null
}
