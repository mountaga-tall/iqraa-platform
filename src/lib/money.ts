/**
 * IQRAA stores monetary values as integer XOF amounts.
 * Never convert money to floating-point values for persistence or calculations.
 */
export function formatXof(amount: number, locale: "fr" | "ar" | "en" = "fr"): string {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new RangeError("XOF amount must be a non-negative safe integer.");
  }

  const localeTag = locale === "ar" ? "ar-CI" : locale === "en" ? "en-GH" : "fr-CI";

  return new Intl.NumberFormat(localeTag, {
    style: "currency",
    currency: "XOF",
    maximumFractionDigits: 0,
  }).format(amount);
}
