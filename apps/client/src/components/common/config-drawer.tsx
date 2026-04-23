import { useEffect, useState, type SVGProps } from 'react'
import { Item, Root as Radio } from '@radix-ui/react-radio-group'
import {
  Button,
  DropdownMenuItem,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  useSidebar,
} from '@gce/ui'
import { CircleCheck, RotateCcw, Settings } from 'lucide-react'
import { IconDir } from '@/assets/custom/icon-dir'
import { IconLayoutCompact } from '@/assets/custom/icon-layout-compact'
import { IconLayoutDefault } from '@/assets/custom/icon-layout-default'
import { IconLayoutFull } from '@/assets/custom/icon-layout-full'
import { IconSidebarFloating } from '@/assets/custom/icon-sidebar-floating'
import { IconSidebarInset } from '@/assets/custom/icon-sidebar-inset'
import { IconSidebarSidebar } from '@/assets/custom/icon-sidebar-sidebar'
import { IconThemeDark } from '@/assets/custom/icon-theme-dark'
import { IconThemeLight } from '@/assets/custom/icon-theme-light'
import { IconThemeSystem } from '@/assets/custom/icon-theme-system'
import { cn } from '@/lib/utils'
import { useDirection } from '@/context/direction-provider'
import { type Collapsible, useLayout } from '@/context/layout-provider'
import { useTheme } from '@/context/theme-provider'
import { useTranslation } from 'react-i18next'

type ConfigDrawerProps = {
  triggerMode?: 'icon' | 'menu'
}

export function ConfigDrawer({ triggerMode = 'icon' }: ConfigDrawerProps) {
  const { setOpen } = useSidebar()
  const { resetDir } = useDirection()
  const { resetTheme } = useTheme()
  const { resetLayout } = useLayout()
  const { t } = useTranslation()

  const handleReset = () => {
    setOpen(true)
    resetDir()
    resetTheme()
    resetLayout()
  }

  return (
    <Sheet>
      <SheetTrigger asChild>
        {triggerMode === 'menu' ? (
          <DropdownMenuItem
            onSelect={(e) => e.preventDefault()}
            className='cursor-pointer'
          >
            <Settings aria-hidden='true' />
            <span>{t('page.system.themeSettings')}</span>
          </DropdownMenuItem>
        ) : (
          <Button
            size='icon'
            variant='ghost'
            aria-label='Open theme settings'
            aria-describedby='config-drawer-description'
            className='rounded-full'
          >
            <Settings aria-hidden='true' />
          </Button>
        )}
      </SheetTrigger>
      <SheetContent className='flex flex-col'>
        <SheetHeader className='pb-0 text-start'>
          <SheetTitle>{t("page.system.themeSettings")}</SheetTitle>
          <SheetDescription id='config-drawer-description'>
            {t("page.system.themeSettingsDes")}
          </SheetDescription>
        </SheetHeader>
        <div className='flex-1 space-y-6 overflow-y-auto px-4'>
          <DelayedRender delay={500}>
            <ThemeConfig />
            <SidebarConfig />
            <LayoutConfig />
            <DirConfig />
          </DelayedRender>
        </div>
        <SheetFooter>
          <Button
            className='w-full'
            onClick={handleReset}
            aria-label='Reset all settings to default values'
          >
            {t("common.reset")}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

function SectionTitle({
  title,
  showReset = false,
  onReset,
  className,
}: {
  title: string
  showReset?: boolean
  onReset?: () => void
  className?: string
}) {
  return (
    <div
      className={cn(
        'text-muted-foreground mb-2 flex items-center gap-2 text-sm font-semibold',
        className
      )}
    >
      {title}
      {showReset && onReset && (
        <Button
          size='icon'
          variant='secondary'
          className='size-4 rounded-full'
          onClick={onReset}
        >
          <RotateCcw className='size-3' />
        </Button>
      )}
    </div>
  )
}

function RadioGroupItem({
  item,
  isTheme = false,
}: {
  item: {
    value: string
    label: string
    icon: (props: SVGProps<SVGSVGElement>) => React.ReactElement
  }
  isTheme?: boolean
}) {
  return (
    <Item
      value={item.value}
      className={cn('group outline-none', 'transition duration-200 ease-in')}
      aria-label={`Select ${item.label.toLowerCase()}`}
      aria-describedby={`${item.value}-description`}
    >
      <div
        className={cn(
          'ring-border relative rounded-[6px] ring-[1px]',
          'group-data-[state=checked]:ring-primary group-data-[state=checked]:shadow-2xl',
          'group-focus-visible:ring-2'
        )}
        role='img'
        aria-hidden='false'
        aria-label={`${item.label} option preview`}
      >
        <CircleCheck
          className={cn(
            'fill-primary size-6 stroke-white',
            'group-data-[state=unchecked]:hidden',
            'absolute top-0 right-0 translate-x-1/2 -translate-y-1/2'
          )}
          aria-hidden='true'
        />
        <item.icon
          className={cn(
            !isTheme &&
            'stroke-primary fill-primary group-data-[state=unchecked]:stroke-muted-foreground group-data-[state=unchecked]:fill-muted-foreground'
          )}
          aria-hidden='true'
        />
      </div>
      <div
        className='mt-1 text-xs'
        id={`${item.value}-description`}
        aria-live='polite'
      >
        {item.label}
      </div>
    </Item>
  )
}

function ThemeConfig() {
  const { defaultTheme, theme, setTheme } = useTheme()
  const { t } = useTranslation()

  return (
    <div>
      <SectionTitle
        title={t("page.system.themeColor")}
        showReset={theme !== defaultTheme}
        onReset={() => setTheme(defaultTheme)}
      />
      <Radio
        value={theme}
        onValueChange={setTheme}
        className='grid w-full max-w-md grid-cols-3 gap-4'
        aria-label='Select theme preference'
        aria-describedby='theme-description'
      >
        {[
          {
            value: 'system',
            label: t('page.system.systemTheme'),
            icon: IconThemeSystem,
          },
          {
            value: 'light',
            label: t('page.system.lightTheme'),
            icon: IconThemeLight,
          },
          {
            value: 'dark',
            label: t('page.system.darkTheme'),
            icon: IconThemeDark,
          },
        ].map((item) => (
          <RadioGroupItem key={item.value} item={item} isTheme />
        ))}
      </Radio>
      <div id='theme-description' className='sr-only'>
        Choose between system preference, light mode, or dark mode
      </div>
    </div>
  )
}

function SidebarConfig() {
  const { defaultVariant, variant, setVariant } = useLayout()
  const { t } = useTranslation()

  return (
    <div className='max-md:hidden'>
      <SectionTitle
        title={t('page.system.sidebar')}
        showReset={defaultVariant !== variant}
        onReset={() => setVariant(defaultVariant)}
      />
      <Radio
        value={variant}
        onValueChange={setVariant}
        className='grid w-full max-w-md grid-cols-3 gap-4'
        aria-label='Select sidebar style'
        aria-describedby='sidebar-description'
      >
        {[
          {
            value: 'sidebar',
            label: t('page.system.defaultMode'),
            icon: IconSidebarSidebar,
          },
          //不使用这个模式，页面UI content布局会出问题
          // {
          //   value: 'inset',
          //   label: t('page.system.insetMode'),
          //   icon: IconSidebarInset,
          // },
          {
            value: 'floating',
            label: t('page.system.floatingMode'),
            icon: IconSidebarFloating,
          }
        ].map((item) => (
          <RadioGroupItem key={item.value} item={item} />
        ))}
      </Radio>
      <div id='sidebar-description' className='sr-only'>
        Choose between inset, floating, or standard sidebar layout
      </div>
    </div>
  )
}

function LayoutConfig() {
  const { open, setOpen } = useSidebar()
  const { defaultCollapsible, collapsible, setCollapsible } = useLayout()
  const { t } = useTranslation()

  const radioState = open ? 'default' : collapsible

  return (
    <div className='max-md:hidden'>
      <SectionTitle
        title={t('page.system.layout')}
        showReset={radioState !== 'default'}
        onReset={() => {
          setOpen(true)
          setCollapsible(defaultCollapsible)
        }}
      />
      <Radio
        value={radioState}
        onValueChange={(v) => {
          if (v === 'default') {
            setOpen(true)
            return
          }
          setOpen(false)
          setCollapsible(v as Collapsible)
        }}
        className='grid w-full max-w-md grid-cols-3 gap-4'
        aria-label='Select layout style'
        aria-describedby='layout-description'
      >
        {[
          {
            value: 'default',
            label: t("page.system.defaultMode"),
            icon: IconLayoutDefault,
          },
          {
            value: 'icon',
            label: t("page.system.compactMode"),
            icon: IconLayoutCompact,
          },
          // {
          //   value: 'offcanvas',
          //   label: t("page.system.fullMode"),
          //   icon: IconLayoutFull,
          // },
        ].map((item) => (
          <RadioGroupItem key={item.value} item={item} />
        ))}
      </Radio>
      <div id='layout-description' className='sr-only'>
        Choose between default expanded, compact icon-only, or full layout mode
      </div>
    </div>
  )
}

function DirConfig() {
  const { defaultDir, dir, setDir } = useDirection()
  const { t } = useTranslation()

  return (
    <div>
      <SectionTitle
        title={t("page.system.direction")}
        showReset={defaultDir !== dir}
        onReset={() => setDir(defaultDir)}
      />
      <Radio
        value={dir}
        onValueChange={setDir}
        className='grid w-full max-w-md grid-cols-3 gap-4'
        aria-label='Select site direction'
        aria-describedby='direction-description'
      >
        {[
          {
            value: 'ltr',
            label: t("page.system.leftToRight"),
            icon: (props: SVGProps<SVGSVGElement>) => (
              <IconDir dir='ltr' {...props} />
            ),
          },
          {
            value: 'rtl',
            label: t("page.system.rightToLeft"),
            icon: (props: SVGProps<SVGSVGElement>) => (
              <IconDir dir='rtl' {...props} />
            ),
          },
        ].map((item) => (
          <RadioGroupItem key={item.value} item={item} />
        ))}
      </Radio>
      <div id='direction-description' className='sr-only'>
        Choose between left-to-right or right-to-left site direction
      </div>
    </div>
  )
}

function DelayedRender({ children, delay = 0 }: { children: React.ReactNode, delay?: number }) {
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    // requestAnimationFrame 确保在浏览器下一次重绘前执行
    // 使用 setTimeout 可以更灵活地控制在动画开始后多久渲染
    const timer = setTimeout(() => {
      requestAnimationFrame(() => {
        setIsReady(true)
      })
    }, delay)

    return () => clearTimeout(timer)
  }, [delay])

  return isReady ? children : (
    <div className="space-y-8 animate-pulse">
      {[1, 2, 3].map((i) => (
        <div key={i}>
          <div className="h-4 w-20 bg-muted/50 rounded mb-3" />
          <div className="grid grid-cols-3 gap-4">
            <div className="aspect-square rounded-md bg-muted/50" />
            <div className="aspect-square rounded-md bg-muted/50" />
            <div className="aspect-square rounded-md bg-muted/50" />
          </div>
        </div>
      ))}
    </div>
  )
}
