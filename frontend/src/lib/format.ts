export function formatPrice(value: number | string, locale: string): string {
  const amount = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(amount)) return locale === "ar" ? "ج.م —" : "EGP —";
  return new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-EG", {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}

export function formatDate(value: string | Date, locale: string, options?: Intl.DateTimeFormatOptions): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-EG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...options,
  }).format(date);
}

export function formatDateTime(value: string | Date, locale: string): string {
  return formatDate(value, locale, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
}

export function formatNumber(value: number, locale: string): string {
  return new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-EG").format(value);
}

export function formatRelativeTime(value: string | Date, locale: string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return locale === "ar" ? "منذ قليل" : "Recently";

  const diffMinutes = Math.round((Date.now() - date.getTime()) / 60000);
  const formatter = new Intl.RelativeTimeFormat(locale === "ar" ? "ar-EG" : "en-EG", {
    numeric: "auto",
  });

  if (Math.abs(diffMinutes) < 1) return formatter.format(0, "minute");
  if (Math.abs(diffMinutes) < 60) return formatter.format(-diffMinutes, "minute");
  if (Math.abs(diffMinutes) < 24 * 60) return formatter.format(-Math.floor(diffMinutes / 60), "hour");
  if (Math.abs(diffMinutes) < 7 * 24 * 60) return formatter.format(-Math.floor(diffMinutes / (24 * 60)), "day");

  return formatDate(date, locale);
}
