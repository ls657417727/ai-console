import * as React from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

type PasswordInputProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'type'
> & {
  inputClassName?: string
}

const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ className, disabled, inputClassName, ...props }, ref) => {
    const [visible, setVisible] = React.useState(false)

    return (
      <div className={cn('relative', className)}>
        <Input
          {...props}
          className={cn(
            'h-12 rounded-2xl border-slate-200 bg-white/80 pr-12 text-sm shadow-none',
            inputClassName
          )}
          disabled={disabled}
          ref={ref}
          type={visible ? 'text' : 'password'}
        />
        <Button
          aria-label={visible ? 'Hide password' : 'Show password'}
          className='absolute top-1 right-1 h-10 w-10 rounded-xl text-slate-500'
          disabled={disabled}
          onClick={() => setVisible((current) => !current)}
          size='icon'
          type='button'
          variant='ghost'
        >
          {visible ? <EyeOff /> : <Eye />}
        </Button>
      </div>
    )
  }
)

PasswordInput.displayName = 'PasswordInput'

export { PasswordInput }
