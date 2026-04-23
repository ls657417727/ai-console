import * as React from 'react'
import * as SliderPrimitive from '@radix-ui/react-slider'
import { cn } from '@/lib/utils'

const Slider = React.forwardRef<
  React.ComponentRef<typeof SliderPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root>
>(({ className, ...props }, ref) => (
  <SliderPrimitive.Root
    ref={ref}
    data-slot='slider'
    className={cn(
      'relative flex w-full touch-none items-center select-none',
      className
    )}
    {...props}
  >
    <SliderPrimitive.Track className='bg-layout relative h-1.5 w-full grow overflow-hidden rounded-full'>
      <SliderPrimitive.Range className='absolute h-full bg-[#4f7cff]' />
    </SliderPrimitive.Track>
    <SliderPrimitive.Thumb className='block size-3 rounded-full border border-white/70 bg-[#2f68ff] shadow-[0px_1px_6px_0px_rgba(22,93,255,0.35)] transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 dark:border-white/20 dark:shadow-none' />
  </SliderPrimitive.Root>
))
Slider.displayName = SliderPrimitive.Root.displayName

export { Slider }
