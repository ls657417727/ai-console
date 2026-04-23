"use client";

import * as React from "react";
import {
  DayPicker,
  getDefaultClassNames,
  type DayButton,
  type Locale,
} from "react-day-picker";
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

import { Button, buttonVariants } from "./button";

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  captionLayout = "label",
  buttonVariant = "ghost",
  locale,
  formatters,
  components,
  ...props
}: React.ComponentProps<typeof DayPicker> & {
  buttonVariant?: React.ComponentProps<typeof Button>["variant"];
}) {
  const defaultClassNames = getDefaultClassNames();
  const localeCode = locale?.code;
  const isChineseLocale = localeCode?.toLowerCase().startsWith("zh");

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn(
        "w-full p-0 [--cell-radius:1rem] [--cell-size:2.75rem] [--caption-height:2.75rem]",
        className,
      )}
      captionLayout={captionLayout}
      locale={locale}
      formatters={{
        formatCaption: (date) => {
          if (isChineseLocale) {
            return `${date.getFullYear()}年${date.getMonth() + 1}月`;
          }

          return date.toLocaleString(localeCode, {
            month: "long",
            year: "numeric",
          });
        },
        formatMonthDropdown: (date) => {
          if (isChineseLocale) {
            return `${date.getMonth() + 1}月`;
          }

          return date.toLocaleString(localeCode, { month: "short" });
        },
        formatYearDropdown: (date) => `${date.getFullYear()}`,
        ...formatters,
      }}
      classNames={{
        root: cn("w-full", defaultClassNames.root),
        months: cn("flex w-full flex-col gap-6", defaultClassNames.months),
        month: cn("flex w-full flex-col gap-4", defaultClassNames.month),
        nav: cn(
          "absolute inset-x-0 top-0 flex h-(--caption-height) items-center justify-between",
          defaultClassNames.nav,
        ),
        button_previous: cn(
          buttonVariants({ size: "icon", variant: buttonVariant }),
          "size-10 rounded-full bg-[#F5F7FB] p-0 text-text-primary shadow-none hover:bg-[#EBEEF5] aria-disabled:opacity-40",
          defaultClassNames.button_previous,
        ),
        button_next: cn(
          buttonVariants({ size: "icon", variant: buttonVariant }),
          "size-10 rounded-full bg-[#F5F7FB] p-0 text-text-primary shadow-none hover:bg-[#EBEEF5] aria-disabled:opacity-40",
          defaultClassNames.button_next,
        ),
        month_caption: cn(
          "relative flex h-(--caption-height) w-full items-center justify-center px-12",
          defaultClassNames.month_caption,
        ),
        dropdowns: cn(
          "flex h-(--caption-height) items-center justify-center gap-1.5 text-base font-semibold text-text-primary",
          defaultClassNames.dropdowns,
        ),
        dropdown_root: cn(
          "relative rounded-(--cell-radius)",
          defaultClassNames.dropdown_root,
        ),
        dropdown: cn(
          "absolute inset-0 bg-popover opacity-0",
          defaultClassNames.dropdown,
        ),
        caption_label: cn(
          "font-semibold text-text-primary select-none",
          captionLayout === "label"
            ? "text-base"
            : "flex items-center gap-1 text-base [&>svg]:size-3.5 [&>svg]:text-muted-foreground",
          defaultClassNames.caption_label,
        ),
        table: "w-full border-collapse",
        weekdays: cn("flex w-full", defaultClassNames.weekdays),
        weekday: cn(
          "flex-1 text-center text-xs font-medium leading-9 text-text-hint select-none",
          defaultClassNames.weekday,
        ),
        week: cn("mt-2 flex w-full", defaultClassNames.week),
        week_number_header: cn(
          "w-(--cell-size) select-none",
          defaultClassNames.week_number_header,
        ),
        week_number: cn(
          "text-xs text-muted-foreground select-none",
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
          "relative isolate z-0 rounded-l-(--cell-radius) bg-transparent",
          defaultClassNames.range_start,
        ),
        range_middle: cn(
          "rounded-none bg-primary/12 text-text-primary",
          defaultClassNames.range_middle,
        ),
        range_end: cn(
          "relative isolate z-0 rounded-r-(--cell-radius) bg-transparent",
          defaultClassNames.range_end,
        ),
        today: cn(
          "rounded-(--cell-radius) bg-[#F5F7FB] text-text-primary data-[selected=true]:rounded-none",
          defaultClassNames.today,
        ),
        outside: cn(
          "text-text-other aria-selected:text-text-other",
          defaultClassNames.outside,
        ),
        disabled: cn(
          "text-text-other opacity-50",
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
              className={cn("w-full", rootClassName)}
              {...rootProps}
            />
          );
        },
        Chevron: ({ className: chevronClassName, orientation, ...chevronProps }) => {
          if (orientation === "left") {
            return (
              <ChevronLeftIcon
                className={cn("size-4", chevronClassName)}
                {...chevronProps}
              />
            );
          }

          if (orientation === "right") {
            return (
              <ChevronRightIcon
                className={cn("size-4", chevronClassName)}
                {...chevronProps}
              />
            );
          }

          return (
            <ChevronDownIcon
              className={cn("size-4", chevronClassName)}
              {...chevronProps}
            />
          );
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
          );
        },
        ...components,
      }}
      {...props}
    />
  );
}

function CalendarDayButton({
  className,
  day,
  modifiers,
  locale,
  ...props
}: React.ComponentProps<typeof DayButton> & { locale?: Partial<Locale> }) {
  const defaultClassNames = getDefaultClassNames();

  const ref = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (modifiers.focused) {
      ref.current?.focus();
    }
  }, [modifiers.focused]);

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
      data-range-single={modifiers.range_start && modifiers.range_end}
      data-range-start={modifiers.range_start}
      data-range-end={modifiers.range_end}
      data-range-middle={modifiers.range_middle}
      className={cn(
        "relative isolate z-10 flex h-full min-h-(--cell-size) w-full min-w-(--cell-size) rounded-(--cell-radius) border-0 text-sm leading-none font-medium text-text-primary shadow-none data-[range-end=true]:rounded-l-none data-[range-end=true]:rounded-r-(--cell-radius) data-[range-end=true]:bg-primary data-[range-end=true]:text-primary-foreground data-[range-middle=true]:rounded-none data-[range-middle=true]:bg-primary/12 data-[range-middle=true]:text-text-primary data-[range-single=true]:rounded-(--cell-radius) data-[range-start=true]:rounded-l-(--cell-radius) data-[range-start=true]:rounded-r-none data-[range-start=true]:bg-primary data-[range-start=true]:text-primary-foreground data-[selected-single=true]:bg-primary data-[selected-single=true]:text-primary-foreground hover:bg-[#EEF2FF] hover:text-text-primary",
        defaultClassNames.day,
        className,
      )}
      {...props}
    />
  );
}

export { Calendar, CalendarDayButton };
