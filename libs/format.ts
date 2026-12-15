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

export function formatNaira(kobo: number) {
  return nairaFormatter.format(kobo / 100);
}

export function formatDate(date: Date) {
  return dateFormatter.format(date);
}
