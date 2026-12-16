export const BUSINESS_TIME_ZONE = "Africa/Lagos";
export const BUSINESS_DAY_MS = 86_400_000;

const BUSINESS_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const businessDateInputFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: BUSINESS_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function parseBusinessDate(value: string | null): Date | null {
  if (!value) {
    return null;
  }

  const match = BUSINESS_DATE_PATTERN.exec(value);

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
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

export function isBusinessDateOnly(date: Date): boolean {
  return (
    Number.isFinite(date.getTime()) && date.getTime() % BUSINESS_DAY_MS === 0
  );
}

export function formatBusinessDateInput(date: Date): string {
  const year = String(date.getUTCFullYear()).padStart(4, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function getTodayBusinessDateInput(now: Date = new Date()): string {
  const parts = Object.fromEntries(
    businessDateInputFormatter
      .formatToParts(now)
      .map((part) => [part.type, part.value]),
  );

  return `${parts.year}-${parts.month}-${parts.day}`;
}
