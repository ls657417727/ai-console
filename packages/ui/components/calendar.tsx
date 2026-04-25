"use client"

import * as React from "react"
import {
  DayPicker,
  getDefaultClassNames,
  type DayButton,
  type Locale,
} from "react-day-picker"

import { cn } from "@/lib/utils"
import { Button, buttonVariants } from "./button"
import { ChevronLeftIcon, ChevronRightIcon, ChevronDownIcon } from "lucide-react"

export type CalendarViewMode = "date" | "month" | "year" | "decade"

function getDecadeRange(year: number): [number, number] {
  const start = Math.floor(year / 10) * 10
  return [start, start + 9]
}

function getMonths(locale?: Partial<Locale>): string[] {
  const months: string[] = []
  const isZhLocale = locale?.code?.toLowerCase().startsWith("zh")
  for (let i = 0; i < 12; i++) {
    if (isZhLocale) {
      months.push(`${i + 1}月`)
    } else {
      const date = new Date(2000, i, 1)
      months.push(date.toLocaleString(locale?.code, { month: "short" }))
    }
  }
  return months
}

function formatDateCaption(date: Date, locale?: Partial<Locale>): string {
  const isZhLocale = locale?.code?.toLowerCase().startsWith("zh")
  if (isZhLocale) {
    return `${date.getFullYear()}年${date.getMonth() + 1}月`
  }
  return date.toLocaleString(locale?.code, { month: "long", year: "numeric" })
}

function formatMonthCaption(year: number, locale?: Partial<Locale>): string {
  const isZhLocale = locale?.code?.toLowerCase().startsWith("zh")
  if (isZhLocale) {
    return `${year}年`
  }
  return `${year}`
}

function formatYearCaption(year: number, locale?: Partial<Locale>): string {
  const [start, end] = getDecadeRange(year)
  const isZhLocale = locale?.code?.toLowerCase().startsWith("zh")
  if (isZhLocale) {
    return `${start}年 - ${end}年`
  }
  return `${start} - ${end}`
}

function formatDecadeCaption(year: number, locale?: Partial<Locale>): string {
  const [currentStart] = getDecadeRange(year)
  const [prevStart] = getDecadeRange(currentStart - 10)
  const [nextStart] = getDecadeRange(currentStart + 20)
  const isZhLocale = locale?.code?.toLowerCase().startsWith("zh")
  if (isZhLocale) {
    return `${prevStart}年 - ${nextStart - 1}年`
  }
  return `${prevStart} - ${nextStart - 1}`
}

interface MonthPickerProps {
  year: number
  selectedMonth?: number
  locale?: Partial<Locale>
  onMonthSelect: (month: number) => void
  onYearClick: () => void
  onPrevDecade: () => void
  onNextDecade: () => void
}

function MonthPicker({
  year,
  selectedMonth,
  locale,
  onMonthSelect,
  onYearClick,
  onPrevDecade,
  onNextDecade,
}: MonthPickerProps) {
  const months = getMonths(locale)
  const defaultClassNames = getDefaultClassNames()

  return (
    <div className={cn("p-2", defaultClassNames.root)}>
      <div className={cn("flex flex-col gap-4", defaultClassNames.months)}>
        <div className={cn("flex w-full flex-col gap-4", defaultClassNames.month)}>
          <div
            className={cn(
              "flex h-(--cell-size) w-full items-center justify-between px-(--cell-size)",
              defaultClassNames.nav,
            )}
          >
            <Button
              variant="ghost"
              size="icon"
              className={cn(
                buttonVariants({ variant: "ghost" }),
                "size-(--cell-size) p-0 select-none",
              )}
              onClick={onPrevDecade}
            >
              <ChevronLeftIcon className="cn-rtl-flip size-4" />
            </Button>
            <Button
              variant="ghost"
              className="font-medium text-sm hover:bg-accent rounded-(--cell-radius) px-2 py-1"
              onClick={onYearClick}
            >
              {formatMonthCaption(year, locale)}
              <ChevronDownIcon className="size-3.5 ml-1 text-muted-foreground" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={cn(
                buttonVariants({ variant: "ghost" }),
                "size-(--cell-size) p-0 select-none",
              )}
              onClick={onNextDecade}
            >
              <ChevronRightIcon className="cn-rtl-flip size-4" />
            </Button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {months.map((month, index) => (
              <Button
                key={index}
                variant="ghost"
                className={cn(
                  "h-(--cell-size) text-sm font-normal",
                  selectedMonth === index &&
                  "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground",
                )}
                onClick={() => onMonthSelect(index)}
              >
                {month}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

interface YearPickerProps {
  displayYear: number
  selectedYear?: number
  locale?: Partial<Locale>
  onYearSelect: (year: number) => void
  onDecadeClick: () => void
  onPrevDecade: () => void
  onNextDecade: () => void
}

function YearPicker({
  displayYear,
  selectedYear,
  locale,
  onYearSelect,
  onDecadeClick,
  onPrevDecade,
  onNextDecade,
}: YearPickerProps) {
  const [startYear] = getDecadeRange(displayYear)
  const years = Array.from({ length: 10 }, (_, i) => startYear + i)
  const defaultClassNames = getDefaultClassNames()

  return (
    <div className={cn("p-2", defaultClassNames.root)}>
      <div className={cn("flex flex-col gap-4", defaultClassNames.months)}>
        <div className={cn("flex w-full flex-col gap-4", defaultClassNames.month)}>
          <div
            className={cn(
              "flex h-(--cell-size) w-full items-center justify-between px-(--cell-size)",
              defaultClassNames.nav,
            )}
          >
            <Button
              variant="ghost"
              size="icon"
              className={cn(
                buttonVariants({ variant: "ghost" }),
                "size-(--cell-size) p-0 select-none",
              )}
              onClick={onPrevDecade}
            >
              <ChevronLeftIcon className="cn-rtl-flip size-4" />
            </Button>
            <Button
              variant="ghost"
              className="font-medium text-sm hover:bg-accent rounded-(--cell-radius) px-2 py-1"
              onClick={onDecadeClick}
            >
              {formatYearCaption(displayYear, locale)}
              <ChevronDownIcon className="size-3.5 ml-1 text-muted-foreground" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={cn(
                buttonVariants({ variant: "ghost" }),
                "size-(--cell-size) p-0 select-none",
              )}
              onClick={onNextDecade}
            >
              <ChevronRightIcon className="cn-rtl-flip size-4" />
            </Button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {years.map((year) => (
              <Button
                key={year}
                variant="ghost"
                className={cn(
                  "h-(--cell-size) text-sm font-normal",
                  selectedYear === year &&
                  "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground",
                )}
                onClick={() => onYearSelect(year)}
              >
                {year}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

interface DecadePickerProps {
  displayYear: number
  locale?: Partial<Locale>
  onDecadeSelect: (startYear: number) => void
  onPrevRange: () => void
  onNextRange: () => void
}

function DecadePicker({
  displayYear,
  locale,
  onDecadeSelect,
  onPrevRange,
  onNextRange,
}: DecadePickerProps) {
  const [currentStart] = getDecadeRange(displayYear)
  const decades = Array.from({ length: 3 }, (_, i) => currentStart - 10 + i * 10)
  const defaultClassNames = getDefaultClassNames()
  const isZhLocale = locale?.code?.toLowerCase().startsWith("zh")

  const formatDecade = (startYear: number) => {
    const endYear = startYear + 9
    if (isZhLocale) {
      return `${startYear}年 - ${endYear}年`
    }
    return `${startYear} - ${endYear}`
  }

  return (
    <div className={cn("p-2", defaultClassNames.root)}>
      <div className={cn("flex flex-col gap-4", defaultClassNames.months)}>
        <div className={cn("flex w-full flex-col gap-4", defaultClassNames.month)}>
          <div
            className={cn(
              "flex h-(--cell-size) w-full items-center justify-between px-(--cell-size)",
              defaultClassNames.nav,
            )}
          >
            <Button
              variant="ghost"
              size="icon"
              className={cn(
                buttonVariants({ variant: "ghost" }),
                "size-(--cell-size) p-0 select-none",
              )}
              onClick={onPrevRange}
            >
              <ChevronLeftIcon className="cn-rtl-flip size-4" />
            </Button>
            <div className="font-medium text-sm">
              {formatDecadeCaption(displayYear, locale)}
            </div>
            <Button
              variant="ghost"
              size="icon"
              className={cn(
                buttonVariants({ variant: "ghost" }),
                "size-(--cell-size) p-0 select-none",
              )}
              onClick={onNextRange}
            >
              <ChevronRightIcon className="cn-rtl-flip size-4" />
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-2">
            {decades.map((startYear) => (
              <Button
                key={startYear}
                variant="ghost"
                className="h-(--cell-size) text-sm font-normal"
                onClick={() => onDecadeSelect(startYear)}
              >
                {formatDecade(startYear)}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

type CalendarProps = React.ComponentProps<typeof DayPicker> & {
  buttonVariant?: React.ComponentProps<typeof Button>["variant"]
  defaultViewMode?: CalendarViewMode
  onViewModeChange?: (mode: CalendarViewMode) => void
}

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  captionLayout = "label",
  buttonVariant = "ghost",
  locale,
  formatters,
  components,
  month: controlledMonth,
  defaultMonth,
  onMonthChange,
  defaultViewMode = "date",
  onViewModeChange,
  ...props
}: CalendarProps) {
  const defaultClassNames = getDefaultClassNames()

  const [internalMonth, setInternalMonth] = React.useState<Date>(() => {
    if (controlledMonth) return controlledMonth
    if (defaultMonth) return defaultMonth
    return new Date()
  })

  const [viewMode, setViewMode] = React.useState<CalendarViewMode>(defaultViewMode)

  const currentMonth = controlledMonth ?? internalMonth

  const handleMonthChange = React.useCallback(
    (newMonth: Date) => {
      if (!controlledMonth) {
        setInternalMonth(newMonth)
      }
      onMonthChange?.(newMonth)
    },
    [controlledMonth, onMonthChange],
  )

  const handleViewModeChange = React.useCallback(
    (newMode: CalendarViewMode) => {
      setViewMode(newMode)
      onViewModeChange?.(newMode)
    },
    [onViewModeChange],
  )

  const goToPrevDecade = React.useCallback(() => {
    const newDate = new Date(currentMonth)
    newDate.setFullYear(newDate.getFullYear() - 10)
    handleMonthChange(newDate)
  }, [currentMonth, handleMonthChange])

  const goToNextDecade = React.useCallback(() => {
    const newDate = new Date(currentMonth)
    newDate.setFullYear(newDate.getFullYear() + 10)
    handleMonthChange(newDate)
  }, [currentMonth, handleMonthChange])

  const goToPrevRange = React.useCallback(() => {
    const newDate = new Date(currentMonth)
    newDate.setFullYear(newDate.getFullYear() - 30)
    handleMonthChange(newDate)
  }, [currentMonth, handleMonthChange])

  const goToNextRange = React.useCallback(() => {
    const newDate = new Date(currentMonth)
    newDate.setFullYear(newDate.getFullYear() + 30)
    handleMonthChange(newDate)
  }, [currentMonth, handleMonthChange])

  const handleMonthSelect = React.useCallback(
    (month: number) => {
      const newDate = new Date(currentMonth)
      newDate.setMonth(month)
      handleMonthChange(newDate)
      handleViewModeChange("date")
    },
    [currentMonth, handleMonthChange, handleViewModeChange],
  )

  const handleYearSelect = React.useCallback(
    (year: number) => {
      const newDate = new Date(currentMonth)
      newDate.setFullYear(year)
      handleMonthChange(newDate)
      handleViewModeChange("month")
    },
    [currentMonth, handleMonthChange, handleViewModeChange],
  )

  const handleDecadeSelect = React.useCallback(
    (startYear: number) => {
      const newDate = new Date(currentMonth)
      newDate.setFullYear(startYear)
      handleMonthChange(newDate)
      handleViewModeChange("year")
    },
    [currentMonth, handleMonthChange, handleViewModeChange],
  )

  const getSelectedYear = React.useCallback(() => {
    const selected = (props as any).selected
    if (!selected) return undefined
    if (selected instanceof Date) return selected.getFullYear()
    if (selected.from instanceof Date) return selected.from.getFullYear()
    return undefined
  }, [props])

  const getSelectedMonth = React.useCallback(() => {
    const selected = (props as any).selected
    if (!selected) return undefined
    if (selected instanceof Date) return selected.getMonth()
    if (selected.from instanceof Date) return selected.from.getMonth()
    return undefined
  }, [props])

  React.useEffect(() => {
    if (defaultViewMode) {
      setViewMode(defaultViewMode)
    }
  }, [defaultViewMode])

  if (viewMode === "month") {
    return (
      <MonthPicker
        year={currentMonth.getFullYear()}
        selectedMonth={getSelectedMonth()}
        locale={locale}
        onMonthSelect={handleMonthSelect}
        onYearClick={() => handleViewModeChange("year")}
        onPrevDecade={goToPrevDecade}
        onNextDecade={goToNextDecade}
      />
    )
  }

  if (viewMode === "year") {
    return (
      <YearPicker
        displayYear={currentMonth.getFullYear()}
        selectedYear={getSelectedYear()}
        locale={locale}
        onYearSelect={handleYearSelect}
        onDecadeClick={() => handleViewModeChange("decade")}
        onPrevDecade={goToPrevDecade}
        onNextDecade={goToNextDecade}
      />
    )
  }

  if (viewMode === "decade") {
    return (
      <DecadePicker
        displayYear={currentMonth.getFullYear()}
        locale={locale}
        onDecadeSelect={handleDecadeSelect}
        onPrevRange={goToPrevRange}
        onNextRange={goToNextRange}
      />
    )
  }

  const goToPrevMonth = React.useCallback(() => {
    const newDate = new Date(currentMonth)
    newDate.setMonth(newDate.getMonth() - 1)
    handleMonthChange(newDate)
  }, [currentMonth, handleMonthChange])

  const goToNextMonth = React.useCallback(() => {
    const newDate = new Date(currentMonth)
    newDate.setMonth(newDate.getMonth() + 1)
    handleMonthChange(newDate)
  }, [currentMonth, handleMonthChange])

  return (
    <div
      className={cn(
        "p-2 [--cell-radius:var(--radius-md)] [--cell-size:--spacing(7)] group/calendar bg-background in-data-[slot=card-content]:bg-transparent in-data-[slot=popover-content]:bg-transparent dark:bg-input",
        className,
      )}
    >
      <div className={cn("relative flex flex-col gap-4 md:flex-row", defaultClassNames.months)}>
        <div className={cn("flex w-full flex-col gap-4", defaultClassNames.month)}>
          <div
            className={cn(
              "absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1",
              defaultClassNames.nav,
            )}
          >
            <Button
              variant={buttonVariant}
              size="icon"
              className={cn(
                buttonVariants({ variant: buttonVariant }),
                "size-(--cell-size) p-0 select-none aria-disabled:opacity-50",
              )}
              onClick={goToPrevMonth}
            >
              <ChevronLeftIcon className="cn-rtl-flip size-4" />
            </Button>

            <Button
              variant="ghost"
              className="flex items-center gap-1 rounded-(--cell-radius) text-sm font-medium hover:bg-accent px-2 py-1"
              onClick={() => handleViewModeChange("month")}
            >
              {formatDateCaption(currentMonth, locale)}
              <ChevronDownIcon className="size-3.5 text-muted-foreground" />
            </Button>

            <Button
              variant={buttonVariant}
              size="icon"
              className={cn(
                buttonVariants({ variant: buttonVariant }),
                "size-(--cell-size) p-0 select-none aria-disabled:opacity-50",
              )}
              onClick={goToNextMonth}
            >
              <ChevronRightIcon className="cn-rtl-flip size-4" />
            </Button>
          </div>

          <DayPicker
            showOutsideDays={showOutsideDays}
            captionLayout={captionLayout}
            locale={locale}
            month={currentMonth}
            onMonthChange={handleMonthChange}
            formatters={{
              formatMonthDropdown: (date) =>
                date.toLocaleString(locale?.code, { month: "short" }),
              ...formatters,
            }}
            classNames={{
              root: cn("w-fit", defaultClassNames.root),
              months: cn("relative", defaultClassNames.months),
              month: cn("flex w-full flex-col", defaultClassNames.month),
              nav: cn("hidden", defaultClassNames.nav),
              month_caption: cn("hidden", defaultClassNames.month_caption),
              dropdowns: cn("hidden", defaultClassNames.dropdowns),
              caption_label: cn("hidden", defaultClassNames.caption_label),
              table: "w-full border-collapse",
              weekdays: cn("flex", defaultClassNames.weekdays),
              weekday: cn(
                "flex-1 rounded-(--cell-radius) text-[0.8rem] font-normal text-muted-foreground select-none",
                defaultClassNames.weekday,
              ),
              week: cn("mt-2 flex w-full", defaultClassNames.week),
              week_number_header: cn(
                "w-(--cell-size) select-none",
                defaultClassNames.week_number_header,
              ),
              week_number: cn(
                "text-[0.8rem] text-muted-foreground select-none",
                defaultClassNames.week_number,
              ),
              day: cn(
                "group/day relative aspect-square h-full w-full rounded-(--cell-radius) p-0 text-center select-none [&:last-child[data-selected=true]_button]:rounded-r-(--cell-radius)",
                props.showWeekNumber
                  ? "[&:nth-child(2)[data-selected=true]_button]:rounded-l-(--cell-radius)"
                  : "[&:first-child[data-selected=true]_button]:rounded-l-(--cell-radius)",
                defaultClassNames.day,
              ),
              range_start: cn(
                "relative isolate z-0 rounded-l-(--cell-radius) bg-muted after:absolute after:inset-y-0 after:right-0 after:w-4 after:bg-muted",
                defaultClassNames.range_start,
              ),
              range_middle: cn("rounded-none", defaultClassNames.range_middle),
              range_end: cn(
                "relative isolate z-0 rounded-r-(--cell-radius) bg-muted after:absolute after:inset-y-0 after:left-0 after:w-4 after:bg-muted",
                defaultClassNames.range_end,
              ),
              today: cn(
                "rounded-(--cell-radius) bg-muted text-foreground data-[selected=true]:rounded-none",
                defaultClassNames.today,
              ),
              outside: cn(
                "text-muted-foreground aria-selected:text-muted-foreground",
                defaultClassNames.outside,
              ),
              disabled: cn(
                "text-muted-foreground opacity-50",
                defaultClassNames.disabled,
              ),
              hidden: cn("invisible", defaultClassNames.hidden),
              ...classNames,
            }}
            components={{
              Root: ({ className: rootClassName, rootRef, ...rootProps }) => {
                return (
                  <div
                    data-slot="calendar"
                    ref={rootRef}
                    className={cn(rootClassName)}
                    {...rootProps}
                  />
                )
              },
              Chevron: ({ className: chevronClassName, orientation, ...chevronProps }) => {
                if (orientation === "left") {
                  return (
                    <ChevronLeftIcon
                      className={cn("cn-rtl-flip size-4", chevronClassName)}
                      {...chevronProps}
                    />
                  )
                }

                if (orientation === "right") {
                  return (
                    <ChevronRightIcon
                      className={cn("cn-rtl-flip size-4", chevronClassName)}
                      {...chevronProps}
                    />
                  )
                }

                return (
                  <ChevronDownIcon className={cn("size-4", chevronClassName)} {...chevronProps} />
                )
              },
              DayButton: ({ ...dayButtonProps }) => (
                <CalendarDayButton locale={locale} {...dayButtonProps} />
              ),
              WeekNumber: ({ children, ...weekNumberProps }) => {
                return (
                  <td {...weekNumberProps}>
                    <div className="flex size-(--cell-size) items-center justify-center text-center">
                      {children}
                    </div>
                  </td>
                )
              },
              ...components,
            }}
            {...props}
          />
        </div>
      </div>
    </div>
  )
}

function CalendarDayButton({
  className,
  day,
  modifiers,
  locale,
  ...props
}: React.ComponentProps<typeof DayButton> & { locale?: Partial<Locale> }) {
  const defaultClassNames = getDefaultClassNames()

  const ref = React.useRef<HTMLButtonElement>(null)
  React.useEffect(() => {
    if (modifiers.focused) ref.current?.focus()
  }, [modifiers.focused])

  return (
    <Button
      ref={ref}
      variant="ghost"
      size="icon"
      data-day={day.date.toLocaleDateString(locale?.code)}
      data-selected-single={
        modifiers.selected &&
        !modifiers.range_start &&
        !modifiers.range_end &&
        !modifiers.range_middle
      }
      data-range-start={modifiers.range_start}
      data-range-end={modifiers.range_end}
      data-range-middle={modifiers.range_middle}
      className={cn(
        "relative isolate z-10 flex aspect-square size-auto w-full min-w-(--cell-size) flex-col gap-1 border-0 leading-none font-normal data-[range-end=true]:rounded-(--cell-radius) data-[range-end=true]:rounded-r-(--cell-radius) data-[range-end=true]:bg-primary data-[range-end=true]:text-primary-foreground data-[range-middle=true]:rounded-none data-[range-middle=true]:bg-muted data-[range-middle=true]:text-foreground data-[range-start=true]:rounded-(--cell-radius) data-[range-start=true]:rounded-l-(--cell-radius) data-[range-start=true]:bg-primary data-[range-start=true]:text-primary-foreground data-[selected-single=true]:bg-primary data-[selected-single=true]:text-primary-foreground dark:hover:text-foreground [&>span]:text-xs [&>span]:opacity-70",
        defaultClassNames.day,
        className,
      )}
      {...props}
    />
  )
}

export { Calendar, CalendarDayButton }
