import { isNotEmpty } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { X } from "lucide-react";
import type React from "react";

type Props = {
  value?: string | boolean | number | null | Array<any>;
  className?: string;
  disabled?: boolean;
  onClick?: (e: React.MouseEvent<HTMLSpanElement>) => void;
} & Omit<React.HTMLAttributes<HTMLSpanElement>, "onClick">;
/**select,input清除按钮 */
export default function InputClear({ value, className, disabled = false, onClick, ...props }: Props) {
  if (!isNotEmpty(value)) return null
  return <span
    {...props}
    style={{ right: '0.75rem' }}
    aria-disabled={disabled || undefined}
    className={cn(
      'bg-black/5 hover:bg-black/15 rounded-full block transition-all p-[2px] size-4 flex items-center justify-center z-[99] absolute right-3 top-[50%] translate-y-[-50%] cursor-pointer',
      disabled && 'cursor-not-allowed pointer-events-none opacity-40',
      className
    )}
    onMouseDown={(e) => {
      e.preventDefault();
      e.stopPropagation();
    }}
    onPointerDown={(e) => {
      e.preventDefault();
      e.stopPropagation();
    }}
    onClick={(e) => {
      e.stopPropagation();
      if (disabled) return
      onClick?.(e)
    }}
  >
    <X className="size-3"></X>
  </span>
}
