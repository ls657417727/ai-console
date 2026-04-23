import { useLocation, useRouter } from '@tanstack/react-router'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { useAuth } from '@/context/auth-provider'
import { useTranslation } from 'react-i18next'
import { useState } from 'react'

interface SignOutDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SignOutDialog({ open, onOpenChange }: SignOutDialogProps) {
  const { t } = useTranslation()
  const router = useRouter() // 获取 router 实例
  const { logout } = useAuth()
  const [isLoading, setIsLoading] = useState(false)
  const handleSignOut = async () => {
    setIsLoading(true)
    await logout();
    setIsLoading(false)
    router.invalidate()
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('common.tip')}
      desc={t('page.system.logoutContent')}
      handleConfirm={handleSignOut}
      isLoading={isLoading}
    />
  )
}
