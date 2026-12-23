/** Quick checks on what's typed. The backend makes the real ones (spec 1.9). */

export function checkName(name: string, what: string) {
  return name.trim() ? undefined : `Enter a name for the ${what}`;
}

/**
 * Reads "$18,000" or "18000" as 18000. Returns undefined for anything else, such as "12,50", because
 * a guess at what was meant could be a very different amount.
 */
export function parseDollars(text: string) {
  const digits = text.trim().match(/^\$?\s*(\d+|\d{1,3}(?:,\d{3})+)$/)?.[1];
  return digits === undefined ? undefined : Number(digits.replaceAll(",", ""));
}

/** Reads "50%" or "50" as 50. Returns undefined for anything else. */
export function parsePercent(text: string) {
  const digits = text.trim().match(/^(\d+)\s*%?$/)?.[1];
  return digits === undefined ? undefined : Number(digits);
}

export function checkValue(value: string) {
  return parseDollars(value) === undefined ? "Enter a value in whole dollars, 0 or more" : undefined;
}

export function checkProbability(value: string) {
  const percent = parsePercent(value);
  return percent === undefined || percent > 100 ? "Enter a whole number from 0 to 100" : undefined;
}
