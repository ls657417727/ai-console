import * as React from "react";
import { cn } from "@/lib/utils";
import InputClear from "@/custom/input-clear";
import { Button } from "./button";
import { Eye, EyeOff } from "lucide-react";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input"> & {
  /**显示关闭按钮 */
  close?: boolean;
  /**显示密码 type === 'password' */
  showPassword?: boolean;
  boxClassName?: string;
  showCount?: boolean;
}>(
  ({ className, close = false, showPassword = false, type, boxClassName, showCount, ...props }, ref) => {
    const [_showPassword, setShowPassword] = React.useState(false)
    const inputRef = React.useRef<HTMLInputElement>(null)
    const initialLength = React.useMemo(() => {
      const baseValue = props.value ?? props.defaultValue ?? ""
      return String(baseValue).length
    }, [props.defaultValue, props.value])
    const [inputLength, setInputLength] = React.useState(initialLength)

    React.useEffect(() => {
      if (props.value === undefined) return
      setInputLength(String(props.value ?? "").length)
    }, [props.value])

    const setRefs = (node: HTMLInputElement | null) => {
      inputRef.current = node
      if (typeof ref === 'function') {
        ref(node)
      } else if (ref) {
        ref.current = node
      }
    }

    const handleClear = () => {
      if (props.disabled) return
      setInputLength(0)
      props.onChange?.({ target: { value: '', name: props.name || '' } } as any)
      if (!props.onChange && inputRef.current) {
        inputRef.current.value = ''
      }
      // 重新聚焦到输入框
      requestAnimationFrame(() => inputRef.current?.focus())
    }

    const handleChange: React.ChangeEventHandler<HTMLInputElement> = (event) => {
      setInputLength(event.target.value.length)
      props.onChange?.(event)
    }

    const getType = () => {
      if (showPassword && !_showPassword) {
        return 'password'
      }
      if (type === 'password') {
        return _showPassword ? 'text' : type
      }
      return type || 'text'
    }

    const countText = typeof props.maxLength === 'number' ? `${inputLength}/${props.maxLength}` : `${inputLength}`
    const hasAction = close || showPassword
    const inputPaddingClass = showCount
      ? (hasAction ? 'pr-28' : 'pr-16')
      : (close && showPassword ? 'pr-14' : (hasAction ? 'pr-7' : ''))
    const shouldRenderAffix = showCount || hasAction

    return (
      <div className={cn("w-full group relative", boxClassName)} data-show-count={showCount || undefined}>
        <input
          autoComplete={'off'}
          type={getType()}
          className={cn(
            "bg-background dark:bg-input border-input hover:border-primary focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 disabled:bg-background/80 dark:disabled:bg-input/80 h-8 rounded-sm border px-2.5 py-1 text-base transition-colors file:h-6 file:text-sm file:font-medium focus-visible:ring-2 aria-invalid:ring-2 md:text-sm w-full min-w-0 truncate [text-overflow:ellipsis] outline-none file:inline-flex file:border-0 file:bg-transparent file:text-foreground placeholder:text-muted-foreground [&::placeholder]:whitespace-nowrap [&::placeholder]:overflow-hidden [&::placeholder]:text-ellipsis disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
            inputPaddingClass,
            // 后续内置几个padding：目前就close和password
            className,
          )}
          ref={setRefs}
          {...props}
          onChange={handleChange}
        />
        {shouldRenderAffix && (
          <div
            className={cn(
              "flex items-center gap-1 absolute h-8 rounded-sm top-[50%] translate-y-[-50%] z-9 bg-transparent right-1 pr-1",
              hasAction ? 'cursor-pointer' : 'cursor-default',
            )}
          >
            {showCount && (
              <span className='select-none text-xs leading-none text-muted-foreground tabular-nums'>
                {countText}
              </span>
            )}
            {close && <InputClear disabled={props.disabled} value={props.value as string} onClick={handleClear} className={'group-hover:opacity-100 opacity-0 none z-2 relative top-[0] right-0! translate-y-[0]'}></InputClear>}
            {/* 密码 */}
            {showPassword && <Button
              type='button'
              size='icon'
              variant='ghost'
              disabled={props.disabled}
              className='h-5 w-5 text-muted-foreground hover:bg-background/80'
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {_showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
            </Button>}
          </div>
        )}
      </div>

    );
  },
);
Input.displayName = "Input";

export { Input };
