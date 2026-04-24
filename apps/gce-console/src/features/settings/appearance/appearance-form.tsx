import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { ChevronDownIcon } from '@radix-ui/react-icons'
import { zodResolver } from '@hookform/resolvers/zod'
import { fonts } from '@/config/fonts'
import { showSubmittedData } from '@/lib/show-submitted-data'
import { cn } from '@/lib/utils'
import { useFont } from '@/context/font-provider'
import { useTheme } from '@/context/theme-provider'
import { Button, buttonVariants, Input, Label } from '@gce/ui'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@gce/ui'
import { RadioGroup, RadioGroupItem } from '@gce/ui'

const appearanceFormSchema = z.object({
  theme: z.enum(['light', 'dark', 'custom']),
  font: z.enum(fonts),
})

type AppearanceFormValues = z.infer<typeof appearanceFormSchema>

export function AppearanceForm() {
  const { font, setFont } = useFont()
  const { theme, setTheme, customColors, setCustomColors, resetCustomColors } = useTheme()

  const defaultValues: Partial<AppearanceFormValues> = {
    theme: (theme as 'light' | 'dark' | 'custom') || 'light',
    font,
  }

  const form = useForm<AppearanceFormValues>({
    resolver: zodResolver(appearanceFormSchema),
    defaultValues,
  })

  function onSubmit(data: AppearanceFormValues) {
    if (data.font != font) setFont(data.font)
    if (data.theme != theme) setTheme(data.theme)

    showSubmittedData(data)
  }

  const handleColorChange = (colorType: 'primary' | 'secondary' | 'accent', value: string) => {
    setCustomColors({ [colorType]: value })
  }

  const currentTheme = form.watch('theme')

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-8'>
        <FormField
          control={form.control}
          name='font'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Font</FormLabel>
              <div className='relative w-max'>
                <FormControl>
                  <select
                    className={cn(
                      buttonVariants({ variant: 'outline' }),
                      'w-[200px] appearance-none font-normal capitalize',
                      'dark:bg-background dark:hover:bg-background'
                    )}
                    {...field}
                  >
                    {fonts.map((font) => (
                      <option key={font} value={font}>
                        {font}
                      </option>
                    ))}
                  </select>
                </FormControl>
                <ChevronDownIcon className='absolute end-3 top-2.5 h-4 w-4 opacity-50' />
              </div>
              <FormDescription className='font-manrope'>
                Set the font you want to use in the dashboard.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='theme'
          render={({ field }) => (
            <FormItem className='space-y-4'>
              <FormLabel>Theme</FormLabel>
              <FormDescription>
                Select the theme for the dashboard.
              </FormDescription>
              <FormMessage />
              <RadioGroup
                onValueChange={(value) => {
                  field.onChange(value)
                  setTheme(value as 'light' | 'dark' | 'custom')
                }}
                defaultValue={field.value}
                className='grid max-w-lg grid-cols-3 gap-6 pt-2'
              >
                <FormItem>
                  <FormLabel className='[&:has([data-state=checked])>div]:border-primary'>
                    <FormControl>
                      <RadioGroupItem value='light' className='sr-only' />
                    </FormControl>
                    <div className='border-muted hover:border-accent items-center rounded-md border-2 p-1 cursor-pointer'>
                      <div className='space-y-2 rounded-sm bg-[#ecedef] p-2'>
                        <div className='space-y-2 rounded-md bg-white p-2 shadow-xs'>
                          <div className='h-2 w-[80px] rounded-lg bg-[#ecedef]' />
                          <div className='h-2 w-[100px] rounded-lg bg-[#ecedef]' />
                        </div>
                        <div className='flex items-center space-x-2 rounded-md bg-white p-2 shadow-xs'>
                          <div className='h-4 w-4 rounded-full bg-[#ecedef]' />
                          <div className='h-2 w-[100px] rounded-lg bg-[#ecedef]' />
                        </div>
                        <div className='flex items-center space-x-2 rounded-md bg-white p-2 shadow-xs'>
                          <div className='h-4 w-4 rounded-full bg-[#ecedef]' />
                          <div className='h-2 w-[100px] rounded-lg bg-[#ecedef]' />
                        </div>
                      </div>
                    </div>
                    <span className='block w-full p-2 text-center font-normal'>
                      Light
                    </span>
                  </FormLabel>
                </FormItem>
                <FormItem>
                  <FormLabel className='[&:has([data-state=checked])>div]:border-primary'>
                    <FormControl>
                      <RadioGroupItem value='dark' className='sr-only' />
                    </FormControl>
                    <div className='border-muted bg-popover hover:bg-accent hover:text-accent-foreground items-center rounded-md border-2 p-1 cursor-pointer'>
                      <div className='space-y-2 rounded-sm bg-slate-950 p-2'>
                        <div className='space-y-2 rounded-md bg-slate-800 p-2 shadow-xs'>
                          <div className='h-2 w-[80px] rounded-lg bg-slate-400' />
                          <div className='h-2 w-[100px] rounded-lg bg-slate-400' />
                        </div>
                        <div className='flex items-center space-x-2 rounded-md bg-slate-800 p-2 shadow-xs'>
                          <div className='h-4 w-4 rounded-full bg-slate-400' />
                          <div className='h-2 w-[100px] rounded-lg bg-slate-400' />
                        </div>
                        <div className='flex items-center space-x-2 rounded-md bg-slate-800 p-2 shadow-xs'>
                          <div className='h-4 w-4 rounded-full bg-slate-400' />
                          <div className='h-2 w-[100px] rounded-lg bg-slate-400' />
                        </div>
                      </div>
                    </div>
                    <span className='block w-full p-2 text-center font-normal'>
                      Dark
                    </span>
                  </FormLabel>
                </FormItem>
                <FormItem>
                  <FormLabel className='[&:has([data-state=checked])>div]:border-primary'>
                    <FormControl>
                      <RadioGroupItem value='custom' className='sr-only' />
                    </FormControl>
                    <div className='border-muted hover:border-accent items-center rounded-md border-2 p-1 cursor-pointer relative overflow-hidden'>
                      <div className='absolute inset-0' style={{
                        background: `linear-gradient(135deg, ${customColors.primary} 0%, ${customColors.secondary} 50%, ${customColors.accent} 100%)`,
                        opacity: 0.2
                      }} />
                      <div className='space-y-2 rounded-sm bg-gradient-to-br from-white to-slate-100 dark:from-slate-800 dark:to-slate-900 p-2 relative'>
                        <div className='space-y-2 rounded-md bg-white dark:bg-slate-700 p-2 shadow-xs'>
                          <div className='h-2 w-[80px] rounded-lg' style={{ backgroundColor: customColors.primary }} />
                          <div className='h-2 w-[100px] rounded-lg bg-[#ecedef] dark:bg-slate-500' />
                        </div>
                        <div className='flex items-center space-x-2 rounded-md bg-white dark:bg-slate-700 p-2 shadow-xs'>
                          <div className='h-4 w-4 rounded-full' style={{ backgroundColor: customColors.accent }} />
                          <div className='h-2 w-[100px] rounded-lg bg-[#ecedef] dark:bg-slate-500' />
                        </div>
                        <div className='flex items-center space-x-2 rounded-md bg-white dark:bg-slate-700 p-2 shadow-xs'>
                          <div className='h-4 w-4 rounded-full' style={{ backgroundColor: customColors.secondary }} />
                          <div className='h-2 w-[100px] rounded-lg bg-[#ecedef] dark:bg-slate-500' />
                        </div>
                      </div>
                    </div>
                    <span className='block w-full p-2 text-center font-normal'>
                      Custom
                    </span>
                  </FormLabel>
                </FormItem>
              </RadioGroup>
            </FormItem>
          )}
        />

        {currentTheme === 'custom' && (
          <div className='space-y-6 p-6 rounded-lg border bg-card/50'>
            <div>
              <h3 className='text-lg font-medium mb-1'>Custom Colors</h3>
              <p className='text-sm text-muted-foreground'>
                Choose your preferred colors for the dashboard theme. Changes are applied in real-time.
              </p>
            </div>

            <div className='grid gap-6'>
              <div className='flex items-center gap-4'>
                <div className='flex items-center gap-3 flex-1'>
                  <div className='relative'>
                    <input
                      type='color'
                      value={customColors.primary}
                      onChange={(e) => handleColorChange('primary', e.target.value)}
                      className='w-12 h-12 rounded-lg cursor-pointer border-2 border-input'
                    />
                  </div>
                  <div>
                    <Label className='font-medium'>Primary Color</Label>
                    <p className='text-xs text-muted-foreground'>Buttons, links, selected state</p>
                  </div>
                </div>
                <div className='flex items-center gap-2'>
                  <div
                    className='w-6 h-6 rounded-md shadow-sm'
                    style={{ backgroundColor: customColors.primary }}
                  />
                  <Input
                    type='text'
                    value={customColors.primary}
                    onChange={(e) => handleColorChange('primary', e.target.value)}
                    className='w-28 h-8 text-xs font-mono'
                  />
                </div>
              </div>

              <div className='flex items-center gap-4'>
                <div className='flex items-center gap-3 flex-1'>
                  <div className='relative'>
                    <input
                      type='color'
                      value={customColors.secondary}
                      onChange={(e) => handleColorChange('secondary', e.target.value)}
                      className='w-12 h-12 rounded-lg cursor-pointer border-2 border-input'
                    />
                  </div>
                  <div>
                    <Label className='font-medium'>Secondary Color</Label>
                    <p className='text-xs text-muted-foreground'>Secondary buttons, tags, borders</p>
                  </div>
                </div>
                <div className='flex items-center gap-2'>
                  <div
                    className='w-6 h-6 rounded-md shadow-sm'
                    style={{ backgroundColor: customColors.secondary }}
                  />
                  <Input
                    type='text'
                    value={customColors.secondary}
                    onChange={(e) => handleColorChange('secondary', e.target.value)}
                    className='w-28 h-8 text-xs font-mono'
                  />
                </div>
              </div>

              <div className='flex items-center gap-4'>
                <div className='flex items-center gap-3 flex-1'>
                  <div className='relative'>
                    <input
                      type='color'
                      value={customColors.accent}
                      onChange={(e) => handleColorChange('accent', e.target.value)}
                      className='w-12 h-12 rounded-lg cursor-pointer border-2 border-input'
                    />
                  </div>
                  <div>
                    <Label className='font-medium'>Accent / Warning Color</Label>
                    <p className='text-xs text-muted-foreground'>Warnings, status indicators, highlights</p>
                  </div>
                </div>
                <div className='flex items-center gap-2'>
                  <div
                    className='w-6 h-6 rounded-md shadow-sm'
                    style={{ backgroundColor: customColors.accent }}
                  />
                  <Input
                    type='text'
                    value={customColors.accent}
                    onChange={(e) => handleColorChange('accent', e.target.value)}
                    className='w-28 h-8 text-xs font-mono'
                  />
                </div>
              </div>
            </div>

            <div className='pt-2'>
              <Button
                type='button'
                variant='outline'
                size='sm'
                onClick={resetCustomColors}
              >
                Reset to Default Colors
              </Button>
            </div>
          </div>
        )}

        <Button type='submit'>Update preferences</Button>
      </form>
    </Form>
  )
}
