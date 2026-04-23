import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import Feedback from '@/assets/svgs/mine/feedback.svg'
import Lock from '@/assets/svgs/mine/lock.svg'
import { useAuth } from '@/context/auth-provider'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/ui/sonner'

type SettingItemConfig = {
  icon: string
  key: string
  title: string
}

const SETTING_ITEMS: SettingItemConfig[] = [
  {
    icon: Lock,
    key: 'change-password',
    title: '修改密码',
  },
  {
    icon: Feedback,
    key: 'feedback',
    title: '意见反馈',
  },
]

function SettingItem({
  icon,
  onClick,
  title,
}: {
  icon: string
  onClick: () => void
  title: string
}) {
  return (
    <button
      className='flex h-14 w-full items-center justify-between rounded-lg bg-[#F5F7FE] px-4 text-left transition active:scale-[0.99]'
      onClick={onClick}
      type='button'
    >
      <div className='flex items-center gap-3'>
        <span className='flex h-6 w-6 items-center justify-center rounded-full text-[#5C7EB8]'>
          <img alt='' className='h-6 w-6' src={icon} />
        </span>
        <span className='text-sm font-medium'>{title}</span>
      </div>
      <ChevronRight className='h-5 w-5 text-[#9AA0AA]' />
    </button>
  )
}

export default function SettingPage() {
  const { t } = useTranslation()
  const auth = useAuth()
  const navigate = useNavigate()
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  function handleItemClick(item: SettingItemConfig) {
    if (item.key === 'change-password') {
      navigate('/app/my/settings/change-password')
      return
    }

    if (item.key === 'feedback') {
      navigate('/app/my/settings/feedback')
      return
    }

    toast.info(
      t('common.comingSoon', {
        defaultValue: `${item.title}功能开发中`,
      })
    )
  }

  async function handleLogout() {
    $dialog.show({
      title: t('my.settings.logoutTitle', { defaultValue: '退出登录' }),
      content: t('my.settings.logoutConfirm', {
        defaultValue: '确定要退出登录吗？',
      }),
      onOK: async () => {
        if (isLoggingOut) return false

        setIsLoggingOut(true)
        try {
          await auth.logout(false)
          navigate('/sign-in', { replace: true })
          return true
        } finally {
          setIsLoggingOut(false)
        }
      },
    })
  }

  return (
    <div className='flex min-h-full flex-1 flex-col bg-white px-4 pt-4 pb-[calc(env(safe-area-inset-bottom)+1rem)]'>
      <div className='space-y-3'>
        {SETTING_ITEMS.map((item) => (
          <SettingItem
            icon={item.icon}
            key={item.key}
            onClick={() => handleItemClick(item)}
            title={t(`my.settings.${item.key}`, { defaultValue: item.title })}
          />
        ))}
      </div>

      <div className='mt-auto pt-8'>
        <Button
          className='mx-auto h-10 w-full rounded bg-[#165DFF] px-4 py-2 text-base font-medium text-white hover:bg-[#165DFF]'
          disabled={isLoggingOut}
          onClick={handleLogout}
          type='button'
        >
          {t('page.login.logoutButton', { defaultValue: '退出登录' })}
        </Button>
      </div>
    </div>
  )
}
