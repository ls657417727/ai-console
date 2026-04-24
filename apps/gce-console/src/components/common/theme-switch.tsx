import { useEffect } from 'react'
import { Check, Moon, Palette, Settings, Sun } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTheme } from '@/context/theme-provider'
import { Button } from '@gce/ui'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@gce/ui'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'

export function ThemeSwitch() {
  const { theme, setTheme, customColors } = useTheme()
  const { t } = useTranslation()
  const navigate = useNavigate()

  useEffect(() => {
    let themeColor = '#fff'
    if (theme === 'dark') {
      themeColor = '#020817'
    } else if (theme === 'custom') {
      themeColor = customColors.primary
    }
    const metaThemeColor = document.querySelector("meta[name='theme-color']")
    if (metaThemeColor) metaThemeColor.setAttribute('content', themeColor)
  }, [theme, customColors.primary])

  const handleCustomTheme = () => {
    if (theme !== 'custom') {
      setTheme('custom')
      toast('已切换到自定义配色模式', {
        description: '点击下方按钮前往设置页面调整颜色',
        action: {
          label: '设置',
          onClick: () => navigate({ to: '/settings/appearance' }),
        },
        icon: <Palette size={16} />,
      })
    } else {
      navigate({ to: '/settings/appearance' })
    }
  }

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant='ghost' size='icon' className='scale-95 rounded-full'>
          <Sun className='size-[1.2rem] scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90' />
          <Moon className='absolute size-[1.2rem] scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0' />
          <span className='sr-only'>Toggle theme</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
        <DropdownMenuItem onClick={() => setTheme('light')}>
          <Sun size={14} className='me-2' />
          {t('page.system.lightTheme')}
          <Check
            size={14}
            className={cn('ms-auto', theme !== 'light' && 'hidden')}
          />
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('dark')}>
          <Moon size={14} className='me-2' />
          {t('page.system.darkTheme')}
          <Check
            size={14}
            className={cn('ms-auto', theme !== 'dark' && 'hidden')}
          />
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('system')}>
          <Monitor size={14} className='me-2' />
          {t('page.system.systemTheme')}
          <Check
            size={14}
            className={cn('ms-auto', theme !== 'system' && 'hidden')}
          />
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleCustomTheme}>
          <div className='flex items-center gap-2 me-2'>
            {theme === 'custom' ? <Settings size={14} /> : <Palette size={14} />}
            <div className='flex -space-x-1'>
              <div
                className='w-3 h-3 rounded-full border border-white'
                style={{ backgroundColor: customColors.primary }}
              />
              <div
                className='w-3 h-3 rounded-full border border-white'
                style={{ backgroundColor: customColors.secondary }}
              />
              <div
                className='w-3 h-3 rounded-full border border-white'
                style={{ backgroundColor: customColors.accent }}
              />
            </div>
          </div>
          {t('page.system.customTheme')}
          {theme === 'custom' ? (
            <Settings size={14} className={cn('ms-auto opacity-50')} />
          ) : (
            <Check
              size={14}
              className={cn('ms-auto', theme !== 'custom' && 'hidden')}
            />
          )}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function Monitor({ size, className }: { size: number; className?: string }) {
  return (
    <svg
      xmlns='http://www.w3.org/2000/svg'
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='2'
      strokeLinecap='round'
      strokeLinejoin='round'
      className={className}
    >
      <rect width='20' height='14' x='2' y='3' rx='2' />
      <line x1='8' x2='16' y1='21' y2='21' />
      <line x1='12' x2='12' y1='17' y2='21' />
    </svg>
  )
}
