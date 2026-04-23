import * as React from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  getGroupSpacesApiV1SpaceGetGroupSpacesUserGet,
  type SpacePageResponse,
} from '@/servers'
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  cn,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
  GEmpty,
  ScrollArea,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@gce/ui'
import { ChevronsUpDown, FolderX, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/auth-provider'
import { TeamActionDialog } from './team-action-dialog'

type PersonalTeamType = Pick<
  SpacePageResponse,
  'space_id' | 'group_name' | 'remark'
>

type TeamSwitcherProps = {
  teams: SpacePageResponse[] | PersonalTeamType[]
}

export function TeamSwitcher({ teams }: TeamSwitcherProps) {
  const { t } = useTranslation()
  const { isMobile } = useSidebar()
  const { userInfo } = useAuth()
  const personalTeam: PersonalTeamType = {
    space_id: 0,
    group_name: t('space.ownSpace'),
    remark: t('space.ownSpaceDescription'),
  }
  const [open, setOpen] = React.useState(false)
  const [activeTeam, setActiveTeam] = React.useState(personalTeam)
  const { data } = useQuery({
    queryKey: ['teamSpaceList'],
    queryFn: () => getGroupSpacesApiV1SpaceGetGroupSpacesUserGet(),
  })
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size='lg'
              className='data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground bg-primary/5'
            >
              <Avatar className='flex aspect-square size-8 items-center justify-center rounded-lg'>
                <AvatarImage
                  src={
                    activeTeam.space_id === 0
                      ? '/images/personal_space.svg'
                      : `/api/v1/space/download_group_logo?space_id=${activeTeam.space_id}`
                  }
                  alt=''
                />
                <AvatarFallback className='rounded-lg'>S</AvatarFallback>
              </Avatar>
              <div className='grid flex-1 text-start text-sm leading-tight'>
                <span className='truncate font-semibold'>
                  {activeTeam.group_name}
                </span>
                <span className='truncate text-xs'>{activeTeam.remark}</span>
              </div>
              <ChevronsUpDown className='ms-auto' />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className='w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg'
            align='start'
            side={isMobile ? 'bottom' : 'right'}
            sideOffset={4}
          >
            <DropdownMenuLabel className='text-muted-foreground text-xs'>
              {t('space.ownSpace')}
            </DropdownMenuLabel>
            <DropdownMenuItem
              key='self'
              onClick={() => setActiveTeam(personalTeam)}
              className={cn(
                activeTeam.space_id === 0 ? 'bg-primary/10' : '',
                'gap-2 p-2'
              )}
            >
              <Avatar className='size-6 rounded-sm'>
                <AvatarImage src={`/images/personal_space.svg`} alt='' />
              </Avatar>
              {t('space.ownSpace')}
            </DropdownMenuItem>
            <DropdownMenuLabel className='text-muted-foreground text-xs'>
              {t('space.spaceTeam')}
            </DropdownMenuLabel>
            {data?.data?.data?.length ? (
              <ScrollArea className='max-h-100'>
                {data.data.data.map((team, index) => (
                  <DropdownMenuItem
                    key={team.space_id}
                    onClick={() => setActiveTeam(team)}
                    className={cn(
                      activeTeam.space_id === team.space_id
                        ? 'bg-primary/10'
                        : '',
                      'group/item gap-2 p-2'
                    )}
                  >
                    <Avatar className='size-6 rounded-sm'>
                      <AvatarImage
                        src={`/api/v1/space/download_group_logo?space_id=${team.space_id}`}
                        alt=''
                      />
                      <AvatarFallback className='rounded-lg'>S</AvatarFallback>
                    </Avatar>
                    {team.group_name}
                    {team.create_user == userInfo?.userId && (
                      <DropdownMenuShortcut>
                        <span className='group/edit text-primary invisible cursor-pointer group-hover/item:visible'>
                          {t('space.setTeamSpace')}
                        </span>
                      </DropdownMenuShortcut>
                    )}
                  </DropdownMenuItem>
                ))}
              </ScrollArea>
            ) : (
              <GEmpty title={t('noData')} icon={{ icon: FolderX }} />
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className='gap-2 p-2'
              onClick={() => setOpen(true)}
            >
              <div className='bg-background flex size-6 items-center justify-center rounded-md border'>
                <Plus className='size-4' />
              </div>
              <div className='text-muted-foreground font-medium'>
                {t('space.createTeamSpace')}
              </div>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
      <TeamActionDialog open={open} onOpenChange={setOpen} />
    </SidebarMenu>
  )
}
