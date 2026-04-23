import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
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
import type { SysMenuTreeVO } from '@/servers'
import { cn, getMenuLabel, getMenuMeta } from '@/lib/utils'
import { matchAllowedPath, normalizePath } from '@/lib/path-match'
import { MenuIcon } from '@/lib/menu-icon'

type MenuTreeNode = Omit<SysMenuTreeVO, 'children'> & { children?: MenuTreeNode[]; badge?: string }

export function NavGroup(node: MenuTreeNode) {
  console.log('node', node)
  const { state, isMobile } = useSidebar()
  const { t } = useTranslation()
  const href = useLocation({ select: (location) => location.href })
  const menuChildren = (node.children || []) as MenuTreeNode[]
  const { hideMenu: parentHide } = getMenuMeta(node)
  const isSpace = node.name === '我的空间'
  const nodeLabel = getMenuLabel(node, t)
  const [open, setOpen] = useState(true)
  console.log('menuChildren', menuChildren)
  return (
    (!parentHide || isSpace) && menuChildren.length > 0 &&
    <Collapsible
      asChild
      open={open}
      onOpenChange={setOpen}
      className='group/sidebar-group select-none'
    >
      <SidebarGroup>
        {(nodeLabel && !isSpace) && (
          <CollapsibleTrigger asChild>
            <SidebarGroupLabel className={cn('text-[12px] text-[#737a87] font-[400] transition-all duration-200 ease-in-out flex items-center justify-between gap-2 pe-1 cursor-pointer')}>
              <div className='flex items-center gap-2'>
                <MenuIcon iconUrl={node.iconUrl} />
                <span className='truncate'>{nodeLabel}</span>
              </div>
              <ChevronRight className='!size-[12px] text-[#010814] transition-transform duration-200 group-data-[state=open]/sidebar-group:rotate-90' />
            </SidebarGroupLabel>
          </CollapsibleTrigger>
        )}
        <CollapsibleContent className='CollapsibleContent overflow-hidden transition-all'>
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
  const { setOpenMobile } = useSidebar()
  const { t } = useTranslation()
  const targetPath = activePath || item.linkUrl || '/'
  const label = getMenuLabel(item, t)
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        isActive={checkIsActive(href, item, true, activePath)}
        tooltip={label || undefined}
      >
        <Link to={targetPath} onClick={() => setOpenMobile(false)}>
          <MenuIcon iconUrl={item.iconUrl} />
          <span>{label}</span>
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
            className='!flex-nowrap whitespace-nowrap overflow-hidden'
          >
            <MenuIcon iconUrl={item.iconUrl} />

            <span className="flex-1 truncate min-w-0 text-left">
              {label}
            </span>

            {item.badge && <NavBadge>{item.badge}</NavBadge>}

            <ChevronRight className='ms-auto shrink-0 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90' />
          </SidebarMenuButton>
        </CollapsibleTrigger>

        <CollapsibleContent className='CollapsibleContent overflow-hidden transition-all'>
          <SidebarMenuSub>
            {item.children?.map((subItem) => {
              const { hideMenu, activeMenu } = getMenuMeta(subItem)
              if (hideMenu) return null
              return (
                <SidebarMenuSubItem key={subItem.id || subItem.name}>
                  <SidebarMenuSubButton
                    asChild
                    isActive={checkIsActive(href, subItem, true, activeMenu)}
                    className='!flex-nowrap whitespace-nowrap overflow-hidden'
                  >
                    <Link
                      to={activeMenu || subItem.linkUrl || '/'}
                      onClick={() => setOpenMobile(false)}
                      className="flex items-center w-full min-w-0 gap-2"
                    >
                      <MenuIcon iconUrl={subItem.iconUrl} />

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
  const label = getMenuLabel(item, t)
  return (
    <SidebarMenuItem>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <SidebarMenuButton
            tooltip={label || undefined}
            isActive={checkIsActive(href, item, false, activePath)}
          >
            <MenuIcon iconUrl={item.iconUrl} />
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
            const { hideMenu, activeMenu } = getMenuMeta(sub)
            if (hideMenu) return null
            return (
              <DropdownMenuItem key={`${sub.name}-${sub.linkUrl}`} asChild>
                <Link
                  to={activeMenu || sub.linkUrl || '/'}
                  className={`${checkIsActive(href, sub, false, activeMenu) ? 'bg-secondary text-layout' : ''}`}
                >
                  <MenuIcon iconUrl={sub.iconUrl} />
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
