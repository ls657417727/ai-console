import { useState, useMemo, useEffect } from 'react'
import { useSearch } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import ApiAccess from './ApiAccess'
import ApiAccessFlow from './ApiAccessFlow'
import ApiAccessSkill from './ApiAccessSkill'
import ChatLink from './ChatLink'
import PlatformPublish from './PlatformPublish'
import { API_TYPE } from './types'

type MenuItem = {
  key: string
  labelKey: string
  component: React.ReactNode
}

interface ApiMainPageProps {
  /**
   * API 类型，决定显示哪种类型的接入方式
   * @default API_TYPE.ASSISTANT
   */
  type?: API_TYPE
}

const ApiMainPage = ({ type = API_TYPE.ASSISTANT }: ApiMainPageProps) => {
  const { t } = useTranslation()
  const search = useSearch({ strict: false })

  const [activeMenu, setActiveMenu] = useState(() => {
    const tab = (search as { tab?: string }).tab
    if (tab === 'platform-publish') return 'platform-publish'
    return 'api-access'
  })

  useEffect(() => {
    const tab = (search as { tab?: string }).tab
    if (tab === 'platform-publish') {
      setActiveMenu('platform-publish')
    }
  }, [search])
  const headerTitle = useMemo(() => {
    const titles = {
      [API_TYPE.ASSISTANT]: t('api.pageTitle.assistant'),
      [API_TYPE.SKILL]: t('api.pageTitle.skill'),
      [API_TYPE.FLOW]: t('api.pageTitle.flow'),
    }
    return titles[type] ?? t('api.pageTitle.assistant')
  }, [type, t])
  const headerDescription = useMemo(() => {
    const descriptions = {
      [API_TYPE.ASSISTANT]: t('api.pageDescription.assistant'),
      [API_TYPE.SKILL]: t('api.pageDescription.skill'),
      [API_TYPE.FLOW]: t('api.pageDescription.flow'),
    }
    return descriptions[type] ?? t('api.pageDescription.assistant')
  }, [type, t])

  // 菜单配置项
  const menuItems = useMemo(
    (): MenuItem[] => [
      {
        key: 'api-access',
        labelKey: t('api.apiAccess'),
        component: getApiAccessComponent(type),
      },
      {
        key: 'no-login-link',
        labelKey: t('api.noLoginLink'),
        component: <ChatLink noLogin type={type} />,
      },
      {
        key: 'login-link',
        labelKey: t('api.loginLink'),
        component: <ChatLink type={type} />,
      },
      {
        key: 'platform-publish',
        labelKey: t('api.platformPublish.title'),
        component: <PlatformPublish type={type} />,
      },
    ],
    [type, t]
  )

  // 当前活动内容
  const activeContent = useMemo(
    () => menuItems.find((item) => item.key === activeMenu)?.component,
    [activeMenu, menuItems]
  )

  return (
    <div className='bg-background-main flex size-full'>
      {/* 左侧菜单组件 */}
      <MenuPanel
        items={menuItems}
        activeKey={activeMenu}
        onChange={setActiveMenu}
        title={t('api.menuTitle')}
      />

      {/* 右侧内容区 */}
      <main
        className='flex-1 overflow-y-auto'
        style={{ scrollBehavior: 'smooth' }}
      >
        <div className='bg-background-main/90 sticky top-0 z-10 border-b backdrop-blur'>
          <div className='px-6 py-4'>
            <h2 className='text-lg font-semibold'>{headerTitle}</h2>
            <p className='text-muted-foreground mt-1 text-sm'>
              {headerDescription}
            </p>
          </div>
        </div>
        <div className='px-6 py-6'>{activeContent}</div>
      </main>
    </div>
  )
}

// 辅助函数：获取 API 接入组件
const getApiAccessComponent = (type: API_TYPE) => {
  const components = {
    [API_TYPE.ASSISTANT]: <ApiAccess />,
    [API_TYPE.SKILL]: <ApiAccessSkill />,
    [API_TYPE.FLOW]: <ApiAccessFlow />,
  }
  return components[type] || <ApiAccess />
}

// 菜单面板组件
const MenuPanel = ({
  items,
  activeKey,
  onChange,
  title,
}: {
  items: MenuItem[]
  activeKey: string
  onChange: (key: string) => void
  title: string
}) => (
  <aside className='bg-background/60 w-56 flex-shrink-0 border-r'>
    <nav className='sticky top-0 p-3'>
      <div className='text-muted-foreground px-3 pb-2 text-xs uppercase'>
        {title}
      </div>
      <ul className='space-y-2'>
        {items.map((item) => (
          <li key={item.key}>
            <button
              role='tab'
              aria-selected={activeKey === item.key}
              className={`w-full rounded-sm px-3 py-2 text-left transition-colors ${activeKey === item.key
                ? 'bg-primary/10 text-primary border-primary/20 border'
                : 'hover:bg-card/60 border border-transparent'
                }`}
              onClick={() => onChange(item.key)}
            >
              {item.labelKey}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  </aside>
)

export default ApiMainPage
