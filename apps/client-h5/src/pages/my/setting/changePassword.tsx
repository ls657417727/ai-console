import { useState } from 'react'
import { currentSysUserUpdatePwdPost } from '@/servers'
import md5 from 'crypto-js/md5'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import CloseEye from '@/assets/svgs/mine/close-eye.svg'
import Eye from '@/assets/svgs/mine/eye.svg'
import WarnTip from '@/assets/svgs/mine/warn-tip.svg'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from '@/components/ui/sonner'

type PasswordFieldProps = {
  label: string
  onChange: (value: string) => void
  placeholder: string
  value: string
  visible: boolean
  onToggleVisible: () => void
  autoComplete?: string
}

function PasswordField({
  autoComplete,
  label,
  onChange,
  onToggleVisible,
  placeholder,
  value,
  visible,
}: PasswordFieldProps) {
  return (
    <div className='flex w-full flex-col items-start gap-2'>
      <p className='text-sm leading-5'>
        <span className='text-[#F53F3F]'>*</span>
        {label}
      </p>
      <div className='relative w-full'>
        <Input
          autoComplete={autoComplete}
          className='h-8 w-full rounded-[4px] border-[#E1E3EF] bg-white px-2 py-[6px] pr-10 text-sm shadow-none placeholder:text-[#6B7280] focus-visible:ring-0 md:text-[16px]'
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          type={visible ? 'text' : 'password'}
          value={value}
        />
        <Button
          className='absolute top-0 right-0 h-8 w-8 rounded-[4px] text-[#6B7280] hover:bg-transparent'
          onClick={onToggleVisible}
          size='icon'
          type='button'
          variant='ghost'
        >
          {visible ? (
            <img alt='Eye' className='h-5 w-5' src={Eye} />
          ) : (
            <img alt='CloseEye' className='h-5 w-5' src={CloseEye} />
          )}
        </Button>
      </div>
    </div>
  )
}

export default function ChangePasswordPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()

  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [oldPasswordVisible, setOldPasswordVisible] = useState(false)
  const [newPasswordVisible, setNewPasswordVisible] = useState(false)
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const canSubmit =
    oldPassword.trim().length > 0 &&
    newPassword.trim().length > 0 &&
    confirmPassword.trim().length > 0 &&
    !isSubmitting

  async function handleSubmit() {
    const trimmedOldPassword = oldPassword.trim()
    const trimmedNewPassword = newPassword.trim()
    const trimmedConfirmPassword = confirmPassword.trim()

    if (!trimmedOldPassword || !trimmedNewPassword || !trimmedConfirmPassword) {
      toast.error(
        t('my.changePassword.required', { defaultValue: '请完整填写密码信息' })
      )
      return
    }

    if (trimmedNewPassword !== trimmedConfirmPassword) {
      toast.error(
        t('my.changePassword.notMatch', {
          defaultValue: '两次输入的新密码不一致',
        })
      )
      return
    }

    setIsSubmitting(true)
    try {
      const { error } = await currentSysUserUpdatePwdPost(
        {
          oldPassword: md5(trimmedOldPassword).toString(),
          password: md5(trimmedNewPassword).toString(),
        },
        {
          hideToast: true,
        }
      )

      if (error) {
        toast.error(
          t('my.changePassword.failed', {
            defaultValue: '修改失败，请检查旧密码后重试',
          })
        )
        return
      }

      toast.success(
        t('my.changePassword.success', { defaultValue: '密码修改成功' })
      )
      navigate('/app/my/settings', { replace: true })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className='gap-4 p-4 pb-[calc(env(safe-area-inset-bottom)+1rem)]'>
      <div className='rounded bg-[#FFF7E8] p-2'>
        <div className='flex items-start gap-2'>
          <img src={WarnTip} alt='Warn' className='mt-0.5 h-4 w-4 shrink-0' />
          <div className='text-sm'>
            {t('my.changePassword.tip', {
              defaultValue:
                '提示：修改密码后，智能体构建平台的密码也会跟着一起',
            })}
          </div>
        </div>
      </div>

      <div className='mt-4 space-y-4'>
        <PasswordField
          autoComplete='current-password'
          label={t('my.changePassword.old', { defaultValue: '旧密码：' })}
          onChange={setOldPassword}
          onToggleVisible={() => setOldPasswordVisible((prev) => !prev)}
          placeholder={t('common.pleaseInput', { defaultValue: '请输入' })}
          value={oldPassword}
          visible={oldPasswordVisible}
        />
        <PasswordField
          autoComplete='new-password'
          label={t('my.changePassword.new', { defaultValue: '新密码：' })}
          onChange={setNewPassword}
          onToggleVisible={() => setNewPasswordVisible((prev) => !prev)}
          placeholder={t('common.pleaseInput', { defaultValue: '请输入' })}
          value={newPassword}
          visible={newPasswordVisible}
        />
        <PasswordField
          autoComplete='new-password'
          label={t('my.changePassword.confirm', { defaultValue: '确认密码：' })}
          onChange={setConfirmPassword}
          onToggleVisible={() => setConfirmPasswordVisible((prev) => !prev)}
          placeholder={t('common.pleaseInput', { defaultValue: '请输入' })}
          value={confirmPassword}
          visible={confirmPasswordVisible}
        />
      </div>

      <div className='mt-auto grid grid-cols-2 gap-4 pt-8'>
        <Button
          className='h-10 rounded border border-[#E1E3EF] bg-white text-sm font-medium shadow-none'
          onClick={() => navigate(-1)}
          type='button'
          variant='outline'
        >
          {t('common.cancel', { defaultValue: '取消' })}
        </Button>
        <Button
          className='h-10 rounded bg-[#165DFF] text-sm font-medium text-white hover:bg-[#165DFF]/90'
          disabled={!canSubmit}
          onClick={handleSubmit}
          type='button'
        >
          {isSubmitting
            ? t('common.submitting', { defaultValue: '提交中...' })
            : t('common.submit', { defaultValue: '提交' })}
        </Button>
      </div>
    </div>
  )
}
