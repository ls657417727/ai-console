import React from 'react'
import { useNavigate } from '@tanstack/react-router'
import { ArrowRight, Laptop, Moon, Sun, icons as LucideIcons, type LucideIcon } from 'lucide-react'
import {
  ScrollArea,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@gce/ui'
import { useSearch } from '@/context/search-provider'
import { useTheme } from '@/context/theme-provider'
import { useAuth } from '@/context/auth-provider'
import SvgIcon from './svg-icon'
import { getMenuLabel } from '@/lib/utils'
import type { SysMenuTreeVO } from '@/servers'
import { useTranslation } from 'react-i18next'

type MenuTreeNode = Omit<SysMenuTreeVO, 'children'> & { children?: MenuTreeNode[]; badge?: string }

type CommandMenuItem = {
  key: string
  label: string
  path: string
  value: string
  icon?: LucideIcon | null
  svgIcon?: string
  badge?: string
  trail?: string
}

export function CommandMenu() {
  const navigate = useNavigate()
  const { setTheme } = useTheme()
  const { open, setOpen } = useSearch()
  const { activeMenuTree } = useAuth()
  const { t } = useTranslation()

  const runCommand = React.useCallback(
    (command: () => unknown) => {
      setOpen(false)
      command()
    },
    [setOpen]
  )

  const menuGroups = React.useMemo(() => {
    const buildItems = (menus: MenuTreeNode[], parents: string[] = []): CommandMenuItem[] => {
      const items: CommandMenuItem[] = []

      menus.forEach((item) => {
        const { hideMenu, activeMenu } = getMenuMeta(item)
        if (hideMenu) return

        const itemLabel = getMenuLabel(item, t)
        const hasChildren = !!item.children && item.children.length > 0
        const nextParents = itemLabel ? [...parents, itemLabel] : parents

        if (hasChildren) {
          items.push(...buildItems(item.children || [], nextParents))
          return
        }

        const path = normalizePath(activeMenu || item.linkUrl)
        if (!path) return

        const IconComp = resolveIcon(item.iconUrl)
        const trail = parents.length ? parents.join(' / ') : undefined

        items.push({
          key: item.id || path,
          label: itemLabel || path,
          path,
          value: [itemLabel, path, ...parents].filter(Boolean).join(' '),
          icon: IconComp,
          svgIcon: !IconComp && item.iconUrl ? item.iconUrl : undefined,
          badge: item.badge,
          trail,
        })
      })

      return items
    }

    return activeMenuTree
      .map((group) => {
        const { hideMenu } = getMenuMeta(group)
        if (hideMenu) return null
        const groupLabel = getMenuLabel(group, t)
        const items = buildItems(group.children || [], groupLabel ? [groupLabel] : [])
        if (!items.length) return null
        return { heading: groupLabel || 'Menu', items }
      })
      .filter(Boolean) as { heading: string; items: CommandMenuItem[] }[]
  }, [activeMenuTree, t])

  return (
    <CommandDialog modal open={open} onOpenChange={setOpen}>
      <CommandInput placeholder={t('components.commandMenu.placeholder')} />
      <CommandList>
        <ScrollArea type='hover' className='h-72 pe-1'>
          <CommandEmpty>{t('components.commandMenu.empty')}</CommandEmpty>
          {menuGroups.map((group) => (
            <CommandGroup key={group.heading} heading={group.heading}>
              {group.items.map((item) => (
                <CommandItem
                  key={item.key}
                  value={item.value}
                  onSelect={() => runCommand(() => navigate({ to: item.path }))}
                >
                  <div className='flex size-4 items-center justify-center'>
                    {item.icon ? (
                      <item.icon className='text-muted-foreground/80 size-4 shrink-0' />
                    ) : item.svgIcon ? (
                      <SvgIcon className='text-muted-foreground/80 size-4 shrink-0' name={item.svgIcon} />
                    ) : (
                      <ArrowRight className='text-muted-foreground/80 size-3' />
                    )}
                  </div>
                  <div className='flex flex-col gap-0.5 overflow-hidden'>
                    <span className='flex items-center gap-2'>
                      <span className='truncate'>{item.label}</span>
                      {item.badge && <span className='text-xs text-muted-foreground'>{item.badge}</span>}
                    </span>
                    {item.trail && (
                      <span className='text-xs text-muted-foreground/80 truncate'>{item.trail}</span>
                    )}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          ))}
          <CommandSeparator />
          <CommandGroup heading={t('components.commandMenu.theme')}>
            <CommandItem onSelect={() => runCommand(() => setTheme('light'))}>
              <Sun /> <span>{t('components.commandMenu.themeLight')}</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => setTheme('dark'))}>
              <Moon className='scale-90' />
              <span>{t('components.commandMenu.themeDark')}</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => setTheme('system'))}>
              <Laptop />
              <span>{t('components.commandMenu.themeSystem')}</span>
            </CommandItem>
          </CommandGroup>
        </ScrollArea>
      </CommandList>
    </CommandDialog>
  )
}

function normalizePath(path?: string | null) {
  if (!path) return ''
  const withLeading = path.startsWith('/') ? path : `/${path}`
  const withoutTrailing = withLeading.replace(/\/+$/, '')
  return withoutTrailing || '/'
}

function getMenuMeta(item: MenuTreeNode) {
  try {
    const extObject = JSON.parse(item.ext || '{}') as { hideMenu?: boolean; activeMenu?: string }
    return {
      hideMenu: extObject.hideMenu ?? false,
      activeMenu: extObject.activeMenu,
    }
  } catch (error) {
    console.error('菜单字段ext配置error', error)
    return { hideMenu: false, activeMenu: undefined }
  }
}

function resolveIcon(iconName?: string): LucideIcon | null {
  if (!iconName) return null
  const IconComp = LucideIcons?.[iconName as keyof typeof LucideIcons] as LucideIcon | undefined
  return IconComp || null
}
