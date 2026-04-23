import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  cn,
  useSidebar,
} from '@gce/ui'
import newChatIcon from '@/assets/imgs/new-chat1.png'
import { setWorkspaceActiveConversationId } from '@/features/workspace/shared'
import SvgIcon from '../common/svg-icon'

type NewChatProps = {
  enabled: boolean
}

export default function NewChat({ enabled }: NewChatProps) {
  const { t } = useTranslation()
  const { state, setOpenMobile } = useSidebar()
  const isCollapsed = state === 'collapsed'
  const newChatLabel = t('page.workspace.newChat')

  if (!enabled) return null

  return (
    <SidebarGroup className='mt-6 mb-2 py-0'>
      <SidebarGroupContent>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              tooltip={newChatLabel}
              className={cn(
                isCollapsed
                  ? 'size-8! p-0! group-data-[collapsible=icon]:[&&]:p-0! justify-center transition-none'
                  : 'h-10! justify-center rounded-md border px-2 py-0 shadow-none transition-none'
              )}
            >
              <Link
                to='/workspace'
                search={{}}
                className={cn(
                  'w-full',
                  isCollapsed
                    ? 'size-8! p-0! justify-center'
                    : 'h-10 justify-center gap-2 overflow-visible px-2'
                )}

                onClick={() =>
                  {
                    setWorkspaceActiveConversationId(null, 'sidebar', 'new', true)
                    setOpenMobile(false)
                  }
                }
              >
                {/* <img src={newChatIcon} alt=''  aria-hidden className='shrink-0 size-6! ' /> */}
                <SvgIcon name={'new-chat'} className='shrink-0 size-6! ' />
                <span
                  className={cn(
                    'truncate text-sm',
                    isCollapsed ? 'sr-only' : 'font-medium'
                  )}
                >
                  {newChatLabel}
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}
