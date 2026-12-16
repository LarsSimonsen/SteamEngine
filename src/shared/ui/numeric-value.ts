/**
 * Whether a displayed catalog value is a number, optionally with a short unit ("1.45", "14–15", "18 × 65 mm",
 * "3000 mAh"). Those are set in Plex Mono with tabular digits; words ("Full resistance curve", "Unknown") stay in
 * Plex Sans.
 */
const numericDisplayValue = /^[-−~≈<>≤≥]?\d[\d\s.,:/+\-−–×≈%()]*(?:\s?[A-Za-zΩµμ°%/²³·()]{1,8})?$/u;

export const isNumericDisplayValue = (value: unknown): boolean =>
    typeof value === "string" && numericDisplayValue.test(value.trim());

export const numericValueClass = "se-numeric-value";
