"use client";

import * as React from "react";
import { enUS, zhCN } from "date-fns/locale";
import { format } from "date-fns";
import { Calendar as CalendarIcon, MoveRight, X } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

import { Button } from "./button";
import { Calendar } from "./calendar";
import {
  DEFAULT_DATE_FORMAT,
  DEFAULT_TIME_FORMAT,
  normalizeRange,
  normalizeToDateFnsFormat,
  parseDateRangeValue,
  toDateRangeValue,
  type DateRangeValue,
} from "./utils/date-picker";
import {
  Drawer,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "./drawer";
import { Input } from "./input";

type DateRangeShowTime = boolean | { format?: string };

export interface DateRangePickerProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> {
  value?: DateRangeValue;
  defaultValue?: DateRangeValue;
  onValueChange?: (value: DateRangeValue) => void;
  locale?: React.ComponentProps<typeof Calendar>["locale"];
  showTime?: DateRangeShowTime;
  format?: string;
  valueFormat?: string;
  placeholder?: [string, string];
  disabled?: boolean;
  numberOfMonths?: number;
}

type TimeUnitInputProps = {
  value: number;
  max: number;
  disabled?: boolean;
  onChange: (value: number) => void;
};

type ClearButtonProps = {
  disabled?: boolean;
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
};

const setDateTimeUnit = (
  date: Date,
  unit: "hour" | "minute" | "second",
  value: number,
) => {
  const next = new Date(date);
  if (unit === "hour") {
    next.setHours(value, next.getMinutes(), next.getSeconds(), next.getMilliseconds());
    return next;
  }

  if (unit === "minute") {
    next.setMinutes(value, next.getSeconds(), next.getMilliseconds());
    return next;
  }

  next.setSeconds(value, next.getMilliseconds());
  return next;
};

const TimeUnitInput = ({
  value,
  max,
  disabled,
  onChange,
}: TimeUnitInputProps) => {
  return (
    <Input
      type="number"
      min={0}
      max={max}
      inputMode="numeric"
      value={value.toString().padStart(2, "0")}
      disabled={disabled}
      onChange={(event) => {
        const raw = event.target.value;
        if (raw === "") {
          onChange(0);
          return;
        }

        let next = Number.parseInt(raw, 10);
        if (Number.isNaN(next)) {
          next = 0;
        }

        onChange(Math.min(max, Math.max(0, next)));
      }}
      className="h-10 w-16 rounded-xl border-[#E8ECF3] bg-[#F8FAFF] px-2 text-center text-base shadow-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
    />
  );
};

const TimeEditor = ({
  date,
  disabled,
  onChange,
}: {
  date: Date;
  disabled?: boolean;
  onChange: (date: Date) => void;
}) => {
  return (
    <div className="flex items-center gap-2">
      <TimeUnitInput
        value={date.getHours()}
        max={23}
        disabled={disabled}
        onChange={(hour) => onChange(setDateTimeUnit(date, "hour", hour))}
      />
      <span className="text-base font-medium text-text-hint">:</span>
      <TimeUnitInput
        value={date.getMinutes()}
        max={59}
        disabled={disabled}
        onChange={(minute) => onChange(setDateTimeUnit(date, "minute", minute))}
      />
      <span className="text-base font-medium text-text-hint">:</span>
      <TimeUnitInput
        value={date.getSeconds()}
        max={59}
        disabled={disabled}
        onChange={(second) => onChange(setDateTimeUnit(date, "second", second))}
      />
    </div>
  );
};

const ClearButton = ({ disabled, onClick }: ClearButtonProps) => {
  return (
    <button
      type="button"
      aria-label="clear date range"
      disabled={disabled}
      className={cn(
        "absolute right-3 top-1/2 z-[2] flex size-6 -translate-y-1/2 items-center justify-center rounded-full bg-[#F2F4F8] text-text-hint transition-all",
        disabled
          ? "cursor-not-allowed opacity-40"
          : "hover:bg-[#E8ECF3] active:scale-95",
      )}
      onMouseDown={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
      onPointerDown={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
      onClick={(event) => {
        event.stopPropagation();
        if (disabled) return;
        onClick(event);
      }}
    >
      <X className="size-3.5" />
    </button>
  );
};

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
  numberOfMonths = 1,
  ...props
}: DateRangePickerProps) {
  const { i18n, t } = useTranslation();
  const isZhLanguage = i18n.language?.toLowerCase().startsWith("zh");
  const showTimeConfig =
    typeof showTime === "object" && showTime !== null ? showTime : undefined;
  const shouldShowTime = Boolean(showTime);
  const isControlled = value !== undefined;
  const resolvedLocale = React.useMemo(() => {
    if (locale) {
      return locale;
    }

    return isZhLanguage ? zhCN : enUS;
  }, [isZhLanguage, locale]);

  const resolvedFormat = React.useMemo(() => {
    if (displayFormat) {
      return displayFormat;
    }

    if (!shouldShowTime) {
      return DEFAULT_DATE_FORMAT;
    }

    const timeFormat = showTimeConfig?.format || DEFAULT_TIME_FORMAT;
    return `${DEFAULT_DATE_FORMAT} ${timeFormat}`;
  }, [displayFormat, shouldShowTime, showTimeConfig?.format]);

  const normalizedDisplayFormat = React.useMemo(() => {
    return normalizeToDateFnsFormat(resolvedFormat);
  }, [resolvedFormat]);

  const resolvedValueFormat = valueFormat || resolvedFormat;

  const normalizedValueFormat = React.useMemo(() => {
    return normalizeToDateFnsFormat(resolvedValueFormat);
  }, [resolvedValueFormat]);

  const parsedValue = React.useMemo(() => {
    return parseDateRangeValue(value, normalizedValueFormat, shouldShowTime);
  }, [normalizedValueFormat, shouldShowTime, value]);

  const [internalRange, setInternalRange] = React.useState<DateRange | undefined>(() => {
    return parseDateRangeValue(defaultValue, normalizedValueFormat, shouldShowTime);
  });
  const [open, setOpen] = React.useState(false);
  const [draftRange, setDraftRange] = React.useState<DateRange | undefined>(() => {
    return parseDateRangeValue(defaultValue, normalizedValueFormat, shouldShowTime);
  });

  const committedRange = isControlled ? parsedValue : internalRange;

  const startPlaceholder =
    placeholder?.[0] ??
    t("common.startDate", {
      defaultValue: isZhLanguage ? "开始日期" : "Start date",
    });
  const endPlaceholder =
    placeholder?.[1] ??
    t("common.endDate", {
      defaultValue: isZhLanguage ? "结束日期" : "End date",
    });
  const drawerTitle = `${startPlaceholder} - ${endPlaceholder}`;
  const showClear = Boolean(committedRange?.from) && (!isControlled || Boolean(onValueChange));

  const displayValues = React.useMemo(() => {
    if (!committedRange?.from) return ["", ""] as const;
    if (!committedRange.to) {
      return [format(committedRange.from, normalizedDisplayFormat), ""] as const;
    }

    return [
      format(committedRange.from, normalizedDisplayFormat),
      format(committedRange.to, normalizedDisplayFormat),
    ] as const;
  }, [committedRange, normalizedDisplayFormat]);

  React.useEffect(() => {
    if (isControlled) return;
    setInternalRange(parseDateRangeValue(defaultValue, normalizedValueFormat, shouldShowTime));
  }, [defaultValue, isControlled, normalizedValueFormat, shouldShowTime]);

  React.useEffect(() => {
    if (open) return;
    setDraftRange(committedRange);
  }, [committedRange, open]);

  const commitRange = (nextRange: DateRange | undefined) => {
    const normalized = normalizeRange(nextRange, shouldShowTime);

    if (!isControlled) {
      setInternalRange(normalized);
    }

    onValueChange?.(toDateRangeValue(normalized, normalizedValueFormat));
    setDraftRange(normalized);
    setOpen(false);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);

    // 抽屉关闭时回退到最近一次已提交的值，避免未确认的选择污染外层展示。
    if (!nextOpen) {
      setDraftRange(committedRange);
      return;
    }

    setDraftRange(committedRange);
  };

  const handleSelect = (nextRange: DateRange | undefined) => {
    // 抽屉内只更新草稿态，真正提交统一走“确认”按钮。
    setDraftRange(nextRange);
  };

  const handleConfirm = () => {
    commitRange(draftRange);
  };

  const handleClear = (event?: React.MouseEvent<HTMLButtonElement>) => {
    event?.stopPropagation();
    commitRange(undefined);
  };

  const hasDraftValue = Boolean(draftRange?.from);

  return (
    <>
      <div className={cn("w-full", className)} {...props}>
        <div className="group relative w-full">
          <button
            type="button"
            className={cn(
              "flex h-10 w-full items-center justify-start rounded-lg border border-[#E8ECF3] bg-background px-4 text-left transition-colors",
              disabled
                ? "cursor-not-allowed opacity-50"
                : "active:bg-[#F8FAFF] hover:border-[#D7DEEA]",
            )}
            disabled={disabled}
            onClick={() => handleOpenChange(true)}
          >
            <span className="flex w-full min-w-0 items-center gap-2 pr-6">
              <CalendarIcon className="size-4 shrink-0 text-text-hint" />
              <span className="flex min-w-0 flex-1 items-center gap-2">
                {!displayValues[0] ? (
                  <span className="truncate text-sm text-text-hint">{startPlaceholder}</span>
                ) : (
                  <span className="truncate text-sm text-text-primary">{displayValues[0]}</span>
                )}
              </span>
              <MoveRight className="size-4 shrink-0 text-text-hint" />
              <span className="flex min-w-0 flex-1 items-center justify-end">
                {!displayValues[1] ? (
                  <span className="truncate text-sm text-text-hint">{endPlaceholder}</span>
                ) : (
                  <span className="truncate text-sm text-text-primary">{displayValues[1]}</span>
                )}
              </span>
            </span>
          </button>

          {showClear && !open ? (
            <ClearButton
              disabled={disabled}
              onClick={(event) => {
                handleClear(event);
              }}
            />
          ) : null}
        </div>
      </div>

      <Drawer open={open} onOpenChange={handleOpenChange}>
        <DrawerContent className="max-h-[88vh] rounded-t-3xl px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
          <DrawerHeader className="px-0 pb-3 text-left">
            <DrawerTitle className="text-center text-base font-semibold text-text-primary">
              {drawerTitle}
            </DrawerTitle>
          </DrawerHeader>

          <div className="min-h-0 flex-1 overflow-y-auto pb-4">
            <div className="rounded-[24px] bg-[#FFFFFF]">
              <Calendar
                locale={resolvedLocale}
                mode="range"
                defaultMonth={draftRange?.from ?? committedRange?.from}
                selected={draftRange}
                onSelect={handleSelect}
                numberOfMonths={numberOfMonths}
                disabled={disabled}
              />
            </div>

            {shouldShowTime && draftRange?.from ? (
              <div className="mt-4 rounded-[24px] border border-[#EEF2F7] bg-[#FBFCFE] p-4">
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="shrink-0 text-sm font-medium text-text-regular">
                      {startPlaceholder}
                    </span>
                    <TimeEditor
                      date={draftRange.from}
                      disabled={disabled}
                      onChange={(nextFrom) => {
                        setDraftRange({ from: nextFrom, to: draftRange.to });
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="shrink-0 text-sm font-medium text-text-regular">
                      {endPlaceholder}
                    </span>
                    <TimeEditor
                      date={draftRange.to ?? draftRange.from}
                      disabled={disabled}
                      onChange={(nextTo) => {
                        setDraftRange({ from: draftRange.from, to: nextTo });
                      }}
                    />
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          <DrawerFooter className="px-0 pt-2">
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                className="h-12 flex-1 rounded-[999px] border-[#E8ECF3] text-base font-semibold text-text-regular shadow-none"
                onClick={() => handleOpenChange(false)}
              >
                {t("common.cancel", {
                  defaultValue: isZhLanguage ? "取消" : "Cancel",
                })}
              </Button>

              <Button
                type="button"
                className="h-12 flex-1 rounded-[999px] text-base font-semibold shadow-none"
                disabled={!hasDraftValue || disabled}
                onClick={handleConfirm}
              >
                {t("common.confirm", {
                  defaultValue: isZhLanguage ? "确认" : "Confirm",
                })}
              </Button>
            </div>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </>
  );
}

export const DatePickerWithRange = DateRangePicker;
export type { DateRangeValue } from "./utils/date-picker";
