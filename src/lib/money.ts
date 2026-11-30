/**
 * IQRAA stores monetary values as integer XOF amounts.
 * Never use floating-point arithmetic for persistence or calculations.
 */
export function formatXof(amount: number, locale: "fr" | "ar" | "en" = "fr"): string {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new RangeError("XOF amount must be a non-negative safe integer.");
  }

  const localeTag = locale === "ar" ? "ar-CI" : locale === "en" ? "en-CI" : "fr-CI";

  return new Intl.NumberFormat(localeTag, {
    style: "currency",
    currency: "XOF",
    maximumFractionDigits: 0,
  }).format(amount);
}
