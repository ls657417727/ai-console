import type { UseFormReturn } from 'react-hook-form'
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
  Input,
  Checkbox,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from '@gce/ui'
import { HelpCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { ConfigurableParam } from './types'

type ConfigurableFormProps = {
  parameters: ConfigurableParam[]
  form: UseFormReturn<Record<string, unknown>>
}

export default function ConfigurableForm({
  parameters,
  form,
}: ConfigurableFormProps) {
  const { t } = useTranslation('space')

  return (
    <div className='grid grid-cols-2 gap-x-6 gap-y-0'>
      {parameters.map((param) => (
        <FormField
          key={param.param_name}
          control={form.control}
          name={param.param_name}
          render={({ field }) => (
            <FormItem>
              <FormLabel className='flex items-center gap-1 '>
                {param.required && <span className='text-error'>*</span>}
                {param.label}
                {param.description && (
                  <TooltipProvider delayDuration={200}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <HelpCircle className='size-3.5 cursor-help text-[#86909c]' />
                      </TooltipTrigger>
                      <TooltipContent side='top'>
                        <p className='text-xs'>{t(param.description)}</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                )}
              </FormLabel>
              <FormControl>{renderControl(param, field)}</FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      ))}
    </div>
  )
}

function renderControl(
  param: ConfigurableParam,
  field: Record<string, unknown>
) {
  const disabled = param.disabled ?? false

  // Select
  if (param.param_type === 'string' && param.valid_values?.length) {
    return (
      <Select
        disabled={disabled}
        value={field.value as string}
        onValueChange={field.onChange as (v: string) => void}
      >
        <SelectTrigger className='w-full'>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {param.valid_values.map((v) => (
            <SelectItem key={v} value={v}>
              {v}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    )
  }

  // Password
  if (param.param_type === 'string' && param.is_password) {
    return (
      <Input
        type='password'
        disabled={disabled}
        value={(field.value as string) ?? ''}
        onChange={field.onChange as React.ChangeEventHandler<HTMLInputElement>}
        onBlur={field.onBlur as () => void}
        ref={field.ref as React.Ref<HTMLInputElement>}
        name={field.name as string}
      />
    )
  }

  // Number
  if (param.param_type === 'int') {
    return (
      <Input
        type='number'
        disabled={disabled}
        value={(field.value as number) ?? ''}
        onChange={field.onChange as React.ChangeEventHandler<HTMLInputElement>}
        onBlur={field.onBlur as () => void}
        ref={field.ref as React.Ref<HTMLInputElement>}
        name={field.name as string}
      />
    )
  }

  // Boolean
  if (param.param_type === 'boolean') {
    return (
      <div className='flex items-center pt-1'>
        <Checkbox
          disabled={disabled}
          checked={(field.value as boolean) ?? false}
          onCheckedChange={(checked) =>
            (field.onChange as (v: boolean) => void)(checked === true)
          }
        />
      </div>
    )
  }

  // Default: string input
  return (
    <Input
      disabled={disabled}
      value={(field.value as string) ?? ''}
      onChange={field.onChange as React.ChangeEventHandler<HTMLInputElement>}
      onBlur={field.onBlur as () => void}
      ref={field.ref as React.Ref<HTMLInputElement>}
      name={field.name as string}
    />
  )
}
