import * as React from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button, Input } from '@gce/ui'
import InputClear from '@gce/ui/custom/input-clear'

type PasswordInputProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'type'
> & {
  ref?: React.Ref<HTMLInputElement>,
  close?:boolean
}

export function PasswordInput({
  close = false,
  className,
  disabled,
  ref,
  ...props
}: PasswordInputProps) {
  // const [showPassword, setShowPassword] = React.useState(false)
  return (
    <div className={cn('relative rounded-md group', className)}>
      <Input
        showPassword={true}
        close={close}
        type={'password'}
        ref={ref}
        disabled={disabled}
        {...props}
      />
      {/* <Button
        type='button'
        size='icon'
        variant='ghost'
        disabled={disabled}
        className='h-5 w-5 text-muted-foreground bg-background absolute end-2 top-1/2 -translate-y-1/2 rounded-md'
        onClick={() => setShowPassword((prev) => !prev)}
      >
        {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
      </Button> */}
    </div>
  )
}
