export type DateRangeFilter = {
  from: string | null;
  to: string | null;
};

export type DateRangeBounds = {
  startTime: number | null;
  endTime: number | null;
};

export function parseDateInput(value: string | null): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
}

export function getDateRangeBounds(filters: DateRangeFilter): DateRangeBounds {
  const from = parseDateInput(filters.from);
  const to = parseDateInput(filters.to);

  return {
    startTime: from ? from.getTime() : null,
    endTime: to ? to.getTime() + 86_400_000 - 1 : null,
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
