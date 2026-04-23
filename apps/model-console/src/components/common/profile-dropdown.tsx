import React from 'react'
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@gce/ui'
import { useAuth } from '@/context/auth-provider'
import useDialogState from '@/hooks/use-dialog-state'
import { SignOutDialog } from '@/components/common/sign-out-dialog'
import { useTranslation } from 'react-i18next'

export function ProfileDropdown() {
  const [open, setOpen] = useDialogState()
  const { userInfo } = useAuth()
  const { t } = useTranslation()
  const displayName = userInfo?.name || userInfo?.username || ''
  const avatarFallback = React.useMemo(() => {
    const base = displayName?.trim()
    if (!base) return 'U'
    const parts = base.split(/\s+/)
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase()
    }
    // 单词或中文名：中文取前两字，否则取前两字符
    const word = parts[0]
    if (/[\u4e00-\u9fa5]/.test(word)) return word.slice(0, 2)
    return (word.slice(0, 2) || 'U').toUpperCase()
  }, [displayName])

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant='ghost' className='relative h-8 w-8 rounded-full'>
            <Avatar className='h-8 w-8'>
              <AvatarImage src={userInfo?.imageUrl || undefined} alt={displayName} />
              <AvatarFallback>{avatarFallback}</AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className='w-56' align='end' forceMount>
          <DropdownMenuLabel className='font-normal'>
            <div className='flex flex-col gap-1.5'>
              <p className='text-sm leading-none font-medium'>
                {userInfo?.username}
              </p>
              <p className='text-muted-foreground text-xs leading-none'>
                {userInfo?.mobile || '-'}
              </p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setOpen(true)} className='flex items-center'>
            {t('page.system.logoutDescription')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <SignOutDialog open={!!open} onOpenChange={setOpen} />
    </>
  )
}
