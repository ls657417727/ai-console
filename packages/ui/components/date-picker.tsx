"use client"

import * as React from "react"
import { format, isValid, parse } from "date-fns"
import { Calendar as CalendarIcon, MoveRight } from "lucide-react"
import type { DateRange } from "react-day-picker"

import InputClear from "@/custom/input-clear"
import { cn } from "@/lib/utils"

import { Button } from "./button"
import { Calendar } from "./calendar"
import { Input } from "./input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "./popover"

const DEFAULT_DATE_FORMAT = "yyyy-MM-dd"
const DEFAULT_TIME_FORMAT = "HH:mm:ss"

export type DateRangeValue = [string, string] | []
type DateRangeShowTime = boolean | { format?: string }

function normalizeToDateFnsFormat(formatPattern: string) {
  return formatPattern
    .replace(/YYYY/g, "yyyy")
    .replace(/YY/g, "yy")
    .replace(/DD/g, "dd")
}

export interface DateRangePickerProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> {
  value?: DateRangeValue
  defaultValue?: DateRangeValue
  onValueChange?: (value: DateRangeValue) => void
  locale?: React.ComponentProps<typeof Calendar>["locale"]
  showTime?: DateRangeShowTime
  format?: string
  valueFormat?: string
  placeholder?: [string, string]
  disabled?: boolean
  numberOfMonths?: number
  popoverContentClassName?: string
}

type TimeUnitInputProps = {
  value: number
  max: number
  disabled?: boolean
  onChange: (value: number) => void
}

function parseDateRangeValue(
  value: DateRangeValue | undefined,
  fmt: string,
  showTime: boolean,
): DateRange | undefined {
  if (!value || value.length === 0) return undefined

  const [startStr, endStr] = value
  if (!startStr) return undefined

  const from = parse(startStr, fmt, new Date())
  if (!isValid(from)) return undefined

  let to: Date
  if (endStr) {
    const parsedTo = parse(endStr, fmt, new Date())
    to = isValid(parsedTo) ? parsedTo : from
  } else {
    to = new Date(from)
    if (showTime) {
      to.setHours(23, 59, 59, 999)
    }
  }

  return { from, to }
}

function normalizeRange(
  range: DateRange | undefined,
  showTime: boolean,
): DateRange | undefined {
  if (!range?.from) return undefined
  if (range.to) return range

  const to = new Date(range.from)
  if (showTime) {
    to.setHours(23, 59, 59, 999)
  }

  return { from: range.from, to }
}

function toDateRangeValue(range: DateRange | undefined, fmt: string): DateRangeValue {
  if (!range?.from) return []

  const from = format(range.from, fmt)
  const to = format(range.to ?? range.from, fmt)
  return [from, to]
}

function TimeUnitInput({ value, max, disabled, onChange }: TimeUnitInputProps) {
  return (
    <Input
      type="number"
      min={0}
      max={max}
      value={value.toString().padStart(2, "0")}
      disabled={disabled}
      onChange={(event) => {
        const raw = event.target.value
        if (raw === "") {
          onChange(0)
          return
        }

        let next = Number.parseInt(raw, 10)
        if (Number.isNaN(next)) {
          next = 0
        }
        onChange(Math.min(max, Math.max(0, next)))
      }}
      className="h-6 w-12 px-1 text-center [&::-webkit-inner-spin-button]:appearance-none"
    />
  )
}

function setDateTimeUnit(date: Date, unit: "hour" | "minute" | "second", value: number) {
  const next = new Date(date)
  if (unit === "hour") {
    next.setHours(value, next.getMinutes(), next.getSeconds(), next.getMilliseconds())
    return next
  }
  if (unit === "minute") {
    next.setMinutes(value, next.getSeconds(), next.getMilliseconds())
    return next
  }

  next.setSeconds(value, next.getMilliseconds())
  return next
}

function TimeEditor({
  date,
  disabled,
  onChange,
}: {
  date: Date
  disabled?: boolean
  onChange: (date: Date) => void
}) {
  return (
    <div className="flex items-center gap-1">
      <TimeUnitInput
        value={date.getHours()}
        max={23}
        disabled={disabled}
        onChange={(hour) => onChange(setDateTimeUnit(date, "hour", hour))}
      />
      <span className="text-muted-foreground">:</span>
      <TimeUnitInput
        value={date.getMinutes()}
        max={59}
        disabled={disabled}
        onChange={(minute) => onChange(setDateTimeUnit(date, "minute", minute))}
      />
      <span className="text-muted-foreground">:</span>
      <TimeUnitInput
        value={date.getSeconds()}
        max={59}
        disabled={disabled}
        onChange={(second) => onChange(setDateTimeUnit(date, "second", second))}
      />
    </div>
  )
}

export function DateRangePicker({
  className,
  value,
  defaultValue,
  onValueChange,
  locale,
  showTime = false,
  format: displayFormat,
  valueFormat,
  placeholder,
  disabled = false,
  numberOfMonths = 2,
  popoverContentClassName,
  ...props
}: DateRangePickerProps) {
  const [open, setOpen] = React.useState(false)
  const showTimeConfig = typeof showTime === "object" && showTime !== null ? showTime : undefined
  const shouldShowTime = Boolean(showTime)
  const resolvedFormat = React.useMemo(() => {
    if (displayFormat) {
      return displayFormat
    }
    if (!shouldShowTime) {
      return DEFAULT_DATE_FORMAT
    }
    const timeFormat = showTimeConfig?.format || DEFAULT_TIME_FORMAT
    return `${DEFAULT_DATE_FORMAT} ${timeFormat}`
  }, [displayFormat, shouldShowTime, showTimeConfig?.format])
  const normalizedDisplayFormat = React.useMemo(
    () => normalizeToDateFnsFormat(resolvedFormat),
    [resolvedFormat],
  )
  const resolvedValueFormat = valueFormat || resolvedFormat
  const normalizedValueFormat = React.useMemo(
    () => normalizeToDateFnsFormat(resolvedValueFormat),
    [resolvedValueFormat],
  )
  const isControlled = value !== undefined

  const parsedValue = React.useMemo(() => {
    return parseDateRangeValue(value, normalizedValueFormat, shouldShowTime)
  }, [normalizedValueFormat, shouldShowTime, value])

  const [internalRange, setInternalRange] = React.useState<DateRange | undefined>(() => {
    return parseDateRangeValue(defaultValue, normalizedValueFormat, shouldShowTime)
  })

  React.useEffect(() => {
    if (isControlled) return
    setInternalRange(parseDateRangeValue(defaultValue, normalizedValueFormat, shouldShowTime))
  }, [defaultValue, isControlled, normalizedValueFormat, shouldShowTime])

  const dateRange = isControlled ? parsedValue : internalRange

  const updateRange = React.useCallback(
    (nextRange: DateRange | undefined) => {
      const normalized = normalizeRange(nextRange, shouldShowTime)
      if (!isControlled) {
        setInternalRange(normalized)
      }
      onValueChange?.(toDateRangeValue(normalized, normalizedValueFormat))
    },
    [isControlled, onValueChange, normalizedValueFormat, shouldShowTime],
  )

  const displayValues = React.useMemo(() => {
    if (!dateRange?.from) return ["", ""] as const
    if (!dateRange.to) return [format(dateRange.from, normalizedDisplayFormat), ""] as const
    return [
      format(dateRange.from, normalizedDisplayFormat),
      format(dateRange.to, normalizedDisplayFormat),
    ] as const
  }, [dateRange, normalizedDisplayFormat])

  const startPlaceholder = placeholder?.[0] ?? "Start date"
  const endPlaceholder = placeholder?.[1] ?? "End date"
  const showClear = Boolean(dateRange?.from) && Boolean(onValueChange)

  return (
    <div className={cn("w-full", className)} {...props}>
      <Popover open={open} onOpenChange={setOpen}>
        <div className="group relative w-full">
          <PopoverTrigger
            className="group bg-background dark:bg-input border focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-2 data-[state=open]:border-ring data-[state=open]:ring-ring/50 data-[state=open]:ring-2"
            asChild>
            <Button
              variant="outline"
              className={cn(
                "shadow-none border-input hover:text-text-primary bg-transparent flex w-full items-center justify-start px-3 text-left font-normal",
                !dateRange?.from && "text-muted-foreground",
              )}
              disabled={disabled}
            >
              <span className="flex w-full min-w-0 items-center gap-2">
                <span className="flex min-w-0 flex-1 items-center gap-1">
                  {!displayValues[0] ? (
                    <span className="truncate text-muted-foreground">{startPlaceholder}</span>
                  ) : (
                    <span className="truncate text-foreground">{displayValues[0]}</span>
                  )}
                </span>
                <MoveRight className="size-4 shrink-0 text-muted-foreground" />
                <span className="flex min-w-0 flex-1 items-center">
                  {!displayValues[1] ? (
                    <span className="truncate text-muted-foreground">{endPlaceholder}</span>
                  ) : (
                    <span className="truncate text-foreground">{displayValues[1]}</span>
                  )}
                </span>
                <CalendarIcon
                  className={cn(
                    "size-4 shrink-0 text-muted-foreground opacity-100 transition-opacity",
                    showClear && !open && "group-hover:opacity-0",
                  )}
                />
              </span>
            </Button>
          </PopoverTrigger>
          {showClear && !open ? (
            <InputClear
              className="pointer-events-none z-[2] opacity-0 transition-opacity group-hover:opacity-100 group-hover:pointer-events-auto"
              value={Boolean(dateRange?.from)}
              disabled={disabled}
              onClick={() => updateRange(undefined)}
            />
          ) : null}
        </div>
        <PopoverContent className={cn("w-auto p-0", popoverContentClassName)} align="start">
          <Calendar
            locale={locale}
            mode="range"
            defaultMonth={dateRange?.from}
            selected={dateRange}
            onSelect={(nextRange) => updateRange(nextRange)}
            numberOfMonths={numberOfMonths}
            disabled={disabled}
          />
          {shouldShowTime && dateRange?.from ? (
            <div className="bg-background dark:bg-input flex flex-col gap-2 border-t p-3">
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground w-16 text-right text-sm">{startPlaceholder}:</span>
                <TimeEditor
                  date={dateRange.from}
                  disabled={disabled}
                  onChange={(nextFrom) => updateRange({ from: nextFrom, to: dateRange.to })}
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground w-16 text-right text-sm">{endPlaceholder}:</span>
                <TimeEditor
                  date={dateRange.to ?? dateRange.from}
                  disabled={disabled}
                  onChange={(nextTo) => updateRange({ from: dateRange.from, to: nextTo })}
                />
              </div>
            </div>
          ) : null}
        </PopoverContent>
      </Popover>
    </div>
  )
}

export const DatePickerWithRange = DateRangePicker
