import { describe, expect, it } from "vitest";

import {
  normalizeRange,
  normalizeToDateFnsFormat,
  parseDateRangeValue,
  toDateRangeValue,
} from "@/components/ui/utils/date-picker";

describe("date-picker utils", () => {
  it("normalizes dayjs style format tokens to date-fns tokens", () => {
    expect(normalizeToDateFnsFormat("YYYY-MM-DD HH:mm:ss")).toBe(
      "yyyy-MM-dd HH:mm:ss",
    );
    expect(normalizeToDateFnsFormat("YY/MM/DD")).toBe("yy/MM/dd");
  });

  it("parses complete date range values", () => {
    const range = parseDateRangeValue(
      ["2026-04-01 08:30:00", "2026-04-03 18:45:12"],
      "yyyy-MM-dd HH:mm:ss",
      true,
    );

    expect(range).toBeDefined();
    if (!range?.from) {
      throw new Error("range.from should be defined");
    }

    expect(range.from.getFullYear()).toBe(2026);
    expect(range.from.getMonth()).toBe(3);
    expect(range.from.getDate()).toBe(1);
    expect(range.from.getHours()).toBe(8);
    expect(range?.to?.getDate()).toBe(3);
    expect(range?.to?.getHours()).toBe(18);
    expect(range?.to?.getMinutes()).toBe(45);
    expect(range?.to?.getSeconds()).toBe(12);
  });

  it("fills missing end time when showTime is enabled", () => {
    const range = parseDateRangeValue(
      ["2026-04-01 08:30:00", ""],
      "yyyy-MM-dd HH:mm:ss",
      true,
    );

    expect(range?.to?.getHours()).toBe(23);
    expect(range?.to?.getMinutes()).toBe(59);
    expect(range?.to?.getSeconds()).toBe(59);
  });

  it("normalizes single date selections before submit", () => {
    const range = normalizeRange(
      {
        from: new Date("2026-04-10T00:00:00"),
      },
      false,
    );

    expect(range).toBeDefined();
    if (!range?.from) {
      throw new Error("range.from should be defined");
    }

    expect(range.from.getDate()).toBe(10);
    expect(range?.to?.getDate()).toBe(10);
  });

  it("serializes selected range with the provided format", () => {
    expect(
      toDateRangeValue(
        {
          from: new Date("2026-04-10T08:00:00"),
          to: new Date("2026-04-12T18:30:45"),
        },
        "yyyy-MM-dd HH:mm:ss",
      ),
    ).toEqual(["2026-04-10 08:00:00", "2026-04-12 18:30:45"]);
  });
});
