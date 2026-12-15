const nairaFormatter = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const dateInputFormatter = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function formatNaira(kobo: number) {
  return nairaFormatter.format(kobo / 100);
}

export function formatDate(date: Date) {
  return dateFormatter.format(date);
}

export function formatDateInput(value: string) {
  return dateInputFormatter.format(new Date(`${value}T00:00:00Z`));
}

export function formatDateRangeLabel(filters: {
  from: string | null;
  to: string | null;
}) {
  if (filters.from && filters.to) {
    return `${formatDateInput(filters.from)} – ${formatDateInput(filters.to)}`;
  }

  if (filters.from) {
    return `From ${formatDateInput(filters.from)}`;
  }

  if (filters.to) {
    return `Through ${formatDateInput(filters.to)}`;
  }

  return "All dates";
}
