import { format, isValid, parse } from "date-fns";
import type { DateRange } from "react-day-picker";

export const DEFAULT_DATE_FORMAT = "yyyy-MM-dd";
export const DEFAULT_TIME_FORMAT = "HH:mm:ss";

export type DateRangeValue = [string, string] | [];

export const normalizeToDateFnsFormat = (formatPattern: string) => {
  return formatPattern
    .replace(/YYYY/g, "yyyy")
    .replace(/YY/g, "yy")
    .replace(/DD/g, "dd");
};

export const parseDateRangeValue = (
  value: DateRangeValue | undefined,
  fmt: string,
  showTime: boolean,
): DateRange | undefined => {
  if (!value || value.length === 0) return undefined;

  const [startStr, endStr] = value;
  if (!startStr) return undefined;

  const from = parse(startStr, fmt, new Date());
  if (!isValid(from)) return undefined;

  let to: Date;
  if (endStr) {
    const parsedTo = parse(endStr, fmt, new Date());
    to = isValid(parsedTo) ? parsedTo : from;
  } else {
    to = new Date(from);
    if (showTime) {
      to.setHours(23, 59, 59, 999);
    }
  }

  return { from, to };
};

export const normalizeRange = (
  range: DateRange | undefined,
  showTime: boolean,
): DateRange | undefined => {
  if (!range?.from) return undefined;
  if (range.to) return range;

  const to = new Date(range.from);
  if (showTime) {
    to.setHours(23, 59, 59, 999);
  }

  return { from: range.from, to };
};

export const toDateRangeValue = (
  range: DateRange | undefined,
  fmt: string,
): DateRangeValue => {
  if (!range?.from) return [];

  const from = format(range.from, fmt);
  const to = format(range.to ?? range.from, fmt);
  return [from, to];
};
