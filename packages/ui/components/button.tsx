import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-sm text-[13px] transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-[14px] shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[2px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive:
          "bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/60",
        outline:
          "border bg-background shadow-xs hover:border-primary dark:bg-input/30 dark:border-input dark:hover:bg-input/50",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost:
          "hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50",
        link: "text-primary underline-offset-4 hover:underline px-1!",
      },
      size: {
        default: "h-8 px-4 py-2 has-[>svg]:px-3 leading-[32px]",
        sm: "h-7 rounded-sm gap-1.5 px-2.5 has-[>svg]:px-3 leading-[24px]",
        lg: "h-10 rounded-sm px-5 has-[>svg]:px-4 leading-[40px]",
        icon: "size-8",
        "icon-sm": "size-6",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

const ButtonNumber = React.forwardRef<HTMLButtonElement, {
  className?: string,
  defaultValue?: number,
  value?: number,
  max?: number,
  min?: number,
  step?: number,
  size?: "default" | "sm" | "lg" | "icon",
  onChange?: (value: number) => void
}>(({ className, value: userValue, defaultValue, max = 100, min = 0, step = 1, size = 'sm', onChange }) => {
  if (max <= min) {
    throw new Error('max must be greater than min');
  }
  const isControlled = userValue !== undefined
  const [innerValue, setInnerValue] = React.useState(defaultValue ?? min)
  const value = isControlled ? userValue : innerValue

  const getDecimalCount = (value: number) => {
    return (String(value).split('.')[1] || '').length;
  }
  const roundValue = (value: number, decimalCount: number) => {
    const rounder = Math.pow(10, decimalCount);
    return Math.round(value * rounder) / rounder;
  }
  const clampValue = (value: number) => {
    if (value > max) return max
    if (value < min) return min
    return value
  }
  const updateValue = (nextValue: number) => {
    if (!isControlled) {
      setInnerValue(nextValue)
    }
    onChange?.(nextValue)
  }
  const valueAdd = () => {
    const sum = roundValue(value + step, getDecimalCount(step))
    const nextValue = clampValue(sum)
    if (nextValue === value) return
    updateValue(nextValue)
  }
  const valueReduce = () => {
    const sum = roundValue(value - step, getDecimalCount(step))
    const nextValue = clampValue(sum)
    if (nextValue === value) return
    updateValue(nextValue)
  }
  return (<div className={cn("flex items-center border input-border bg-gray-50 dark:bg-background-login rounded-sm", className)}>
    <Button variant="ghost" size={size} disabled={value <= min} onClick={valueReduce}>-</Button>
    <span className="min-w-10 block text-center">{value}</span>
    <Button variant="ghost" size={size} disabled={value >= max} onClick={valueAdd}>+</Button>
  </div>)
}
)
ButtonNumber.displayName = "ButtonNumber"

export { Button, buttonVariants, ButtonNumber };
