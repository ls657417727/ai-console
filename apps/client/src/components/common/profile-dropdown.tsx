import {
  useEffect,
  useMemo,
  useState,
  type ComponentPropsWithoutRef,
} from 'react'
import { languages } from '@/i18n'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  cn,
  useSidebar,
} from '@gce/ui'
import {
  AmpersandIcon,
  Check,
  Languages,
  LogOut,
  Palette,
  UserIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/auth-provider'
import { useTheme } from '@/context/theme-provider'
import useDialogState from '@/hooks/use-dialog-state'
import { useIsMobile } from '@/hooks/use-mobile'
import { SignOutDialog } from '@/components/common/sign-out-dialog'
import { ConfigDrawer } from './config-drawer'
import SvgIcon from './svg-icon'
import { useNavigate } from '@tanstack/react-router'
import appConfig from '@/config/app'
import { getAtaiAppDomain } from '@/lib/base-ur'
import { navigateToAppWithSso } from '@gce/sso-utils/sso-bridge'
import AuthButton from './auth-button'
import AuthRoute from './auth-route'

export function ProfileDropdown() {
  const navigate = useNavigate()
  const [open, setOpen] = useDialogState()
  const [rootMenuOpen, setRootMenuOpen] = useState(false)
  const [languageSubOpen, setLanguageSubOpen] = useState(false)
  const [themeSubOpen, setThemeSubOpen] = useState(false)
  const { userInfo } = useAuth()
  const { t, i18n } = useTranslation()
  const { theme, setTheme } = useTheme()
  const username = userInfo?.username || ''
  const displayName = userInfo?.name || username || ''
  const displayUsername = username || displayName || ''
  const avatarUrl = userInfo?.imageUrl || ''
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false)
  const avatarFallbackText = useMemo(() => {
    const seed = displayName.trim()
    return seed ? Array.from(seed)[0].toUpperCase() : '?'
  }, [displayName])
  const showAvatarImage = Boolean(avatarUrl) && !avatarLoadFailed
  const currentLanguage = i18n.resolvedLanguage ?? i18n.language
  const activeLanguageLabel =
    languages.find((lang) => currentLanguage?.startsWith(lang.value))?.label ??
    currentLanguage?.toUpperCase() ??
    'EN'

  const isMobile = useIsMobile()
  const { state } = useSidebar()
  const isCollapsed = !isMobile && state === 'collapsed'
  const transitionTimingClass = 'transition-all duration-200 ease-in-out'
  const toggleRootMenu = () => {
    setRootMenuOpen((prev) => !prev)
  }
  const handleRouterLinkWeb = () => {
    navigateToAppWithSso(getAtaiAppDomain() || '/', 'open', {
      ataiDomain: window.serverConfig?.ATAI_DOMAIN,
      clientDomain: window.serverConfig?.CLIENT_DOMAIN,
      tokenKey: appConfig.localStorage.tokenKey,
    })
  }

  useEffect(() => {
    setAvatarLoadFailed(false)
  }, [avatarUrl, userInfo?.id])

  const renderUserAvatar = () => {
    if (showAvatarImage) {
      return (
        <img
          src={avatarUrl}
          alt={displayUsername || 'avatar'}
          className='size-full object-cover'
          onError={() => setAvatarLoadFailed(true)}
        />
      )
    }

    return (
      <span className='text-primary font-medium'>{avatarFallbackText}</span>
    )
  }
  return (
    <>
      <DropdownMenu
        modal={false}
        open={rootMenuOpen}
        onOpenChange={(nextOpen) => {
          setRootMenuOpen(nextOpen)
          if (!nextOpen) {
            setLanguageSubOpen(false)
            setThemeSubOpen(false)
          }
        }}
      >
        <div className='flex w-full items-center'>
          <div className='relative flex size-8 shrink-0 items-center justify-center'>
            <div
              className={cn(
                'absolute inset-0 flex justify-center overflow-hidden',
                transitionTimingClass,
                isCollapsed
                  ? 'max-h-8 -translate-y-[40px] opacity-100'
                  : 'pointer-events-none max-h-0 -translate-y-5 opacity-0'
              )}
              aria-hidden={!isCollapsed}
            >
              <SidebarTrigger
                onClick={(e) => {
                  e.stopPropagation()
                }}
                className={cn(
                  'border-none bg-transparent! transition-transform duration-200 max-md:scale-125',
                  isCollapsed && 'rotate-180'
                )}
              />
            </div>

            <DropdownMenuTrigger asChild>
              <button
                type='button'
                onPointerDown={(e) => {
                  e.preventDefault()
                }}
                onClick={toggleRootMenu}
                className={cn(
                  'dark:bg-layout flex size-8 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-[#E8EFFD]'
                )}
              >
                {renderUserAvatar()}
              </button>
            </DropdownMenuTrigger>
          </div>

          <button
            type='button'
            onPointerDown={(e) => {
              e.preventDefault()
            }}
            onClick={toggleRootMenu}
            className={cn(
              'ms-2 overflow-hidden text-left text-sm whitespace-nowrap',
              transitionTimingClass,
              isCollapsed
                ? 'pointer-events-none ms-0 max-w-0 opacity-0'
                : 'max-w-[160px] cursor-pointer opacity-100'
            )}
            aria-hidden={isCollapsed}
          >
            {displayUsername}
          </button>

          <div
            className={cn(
              'ms-auto overflow-hidden',
              transitionTimingClass,
              isCollapsed
                ? 'pointer-events-none max-w-0 opacity-0'
                : 'max-w-10 opacity-100'
            )}
            aria-hidden={isCollapsed}
          >
            <SidebarTrigger
              onClick={(e) => {
                e.stopPropagation()
              }}
              className={cn(
                'border-none bg-transparent! transition-transform duration-200 max-md:scale-125',
                isCollapsed && 'rotate-180'
              )}
            />
          </div>
        </div>

        <DropdownMenuContent
          className='relative left-[24px] w-[207px]'
          align='end'
          forceMount
        >
          <DropdownMenuItem
            className='h-auto cursor-default flex-col items-start gap-1.5 py-2 focus:bg-transparent'
            onSelect={(e) => e.preventDefault()}
          >
            <div className='flex w-full items-center gap-2'>
              <div className='dark:bg-layout flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E8EFFD]'>
                {renderUserAvatar()}
              </div>
              <div className='min-w-0'>
                <p className='truncate text-sm leading-none font-medium'>
                  {displayUsername || '-'}
                </p>
                {userInfo?.mobile && (
                  <p className='text-muted-foreground mt-1 text-xs leading-none'>
                    {userInfo?.mobile || '-'}
                  </p>
                )}
              </div>
            </div>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuSub
            open={languageSubOpen}
            onOpenChange={setLanguageSubOpen}
          >
            <DropdownMenuSubTrigger className='cursor-pointer'>
              <Languages className='size-[1.05rem]' />
              <span>{activeLanguageLabel}</span>
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              {languages.map((language) => {
                const isActive = currentLanguage?.startsWith(language.value)
                return (
                  <DropdownMenuItem
                    key={language.value}
                    className='cursor-pointer'
                    onSelect={(e) => {
                      e.preventDefault()
                      i18n.changeLanguage(language.value)
                      setLanguageSubOpen(false)
                    }}
                  >
                    <span>{language.label}</span>
                    <Check
                      size={14}
                      className={cn('ms-auto', !isActive && 'opacity-0')}
                    />
                  </DropdownMenuItem>
                )
              })}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuSub open={themeSubOpen} onOpenChange={setThemeSubOpen}>
            <DropdownMenuSubTrigger className='cursor-pointer'>
              <Palette className='size-[1.05rem]' />
              <span>{t('page.system.systemTheme')}</span>
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem
                className='cursor-pointer'
                onSelect={(e) => {
                  e.preventDefault()
                  setTheme('light')
                  setThemeSubOpen(false)
                }}
              >
                {t('page.system.lightTheme')}
                <Check
                  size={14}
                  className={cn('ms-auto', theme !== 'light' && 'opacity-0')}
                />
              </DropdownMenuItem>
              <DropdownMenuItem
                className='cursor-pointer'
                onSelect={(e) => {
                  e.preventDefault()
                  setTheme('dark')
                  setThemeSubOpen(false)
                }}
              >
                {t('page.system.darkTheme')}
                <Check
                  size={14}
                  className={cn('ms-auto', theme !== 'dark' && 'opacity-0')}
                />
              </DropdownMenuItem>
              <DropdownMenuItem
                className='cursor-pointer'
                onSelect={(e) => {
                  e.preventDefault()
                  setTheme('system')
                  setThemeSubOpen(false)
                }}
              >
                {t('page.system.systemTheme')}
                <Check
                  size={14}
                  className={cn('ms-auto', theme !== 'system' && 'opacity-0')}
                />
              </DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          {!isMobile && <ConfigDrawer triggerMode='menu' />}
          <AuthRoute path={['/system-manage']} >
            <DropdownMenuItem
              onClick={() => {
                handleRouterLinkWeb()
              }}
              className='flex cursor-pointer items-center'
            >
              <AmpersandIcon></AmpersandIcon>
              <span>{t('common.backendTitle')}</span>
            </DropdownMenuItem>
          </AuthRoute>
          <AuthRoute path={['/user-center']} >
            <DropdownMenuItem
              onClick={() => {
                navigate({ to: '/user-center' })
              }}
              className='flex cursor-pointer items-center'
            >
              <UserIcon></UserIcon>
              <span>{t('common.userCenter')}</span>
            </DropdownMenuItem>
          </AuthRoute>


          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => setOpen(true)}
            className='flex cursor-pointer items-center'
          >
            <LogOut className='size-[1.05rem]' />
            <span>{t('page.system.logoutDescription')}</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <SignOutDialog open={!!open} onOpenChange={setOpen} />
    </>
  )
}

function SidebarTrigger({
  children = null,
  className,
  onClick,
  ...props
}: ComponentPropsWithoutRef<'button'>) {
  const { toggleSidebar } = useSidebar()

  return (
    <button
      data-sidebar='trigger'
      data-slot='sidebar-trigger'
      className={cn(
        'text-text-regular inline-flex size-8 items-center justify-center',
        className
      )}
      onClick={(event) => {
        onClick?.(event)
        toggleSidebar()
      }}
      {...props}
    >
      <SvgIcon name='menu-callapse' size={32}></SvgIcon>
      <span className='sr-only'>Toggle Sidebar</span>
      {children}
    </button>
  )
}
