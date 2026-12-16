import {
  BUSINESS_DAY_MS,
  parseBusinessDate,
} from "@/libs/business-date";

export type DateRangeFilter = {
  from: string | null;
  to: string | null;
};

export type DateRangeBounds = {
  startTime: number | null;
  endTime: number | null;
};

export function parseDateInput(value: string | null): Date | null {
  return parseBusinessDate(value);
}

export function getDateRangeBounds(filters: DateRangeFilter): DateRangeBounds {
  const from = parseDateInput(filters.from);
  const to = parseDateInput(filters.to);

  return {
    startTime: from ? from.getTime() : null,
    endTime: to ? to.getTime() + BUSINESS_DAY_MS - 1 : null,
  };
}

export function isWithinDateRange(
  date: Date,
  bounds: DateRangeBounds,
): boolean {
  const time = date.getTime();

  if (bounds.startTime !== null && time < bounds.startTime) {
    return false;
  }

  if (bounds.endTime !== null && time > bounds.endTime) {
    return false;
  }

  return true;
}
