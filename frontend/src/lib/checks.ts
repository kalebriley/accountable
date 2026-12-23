/** Quick checks on what's typed. The backend makes the real ones (spec 1.9). */

export function checkName(name: string, what: string) {
  return name.trim() ? undefined : `Enter a name for the ${what}`;
}

/** Reads "$18,000" as 18000. Returns undefined if it isn't a whole number. */
export function parseWhole(text: string) {
  const digits = text.replace(/[$,\s]/g, "");
  return /^\d+$/.test(digits) ? Number(digits) : undefined;
}

/** Reads "50%" as 50. */
export function parsePercent(text: string) {
  return parseWhole(text.replace(/%/g, ""));
}

export function checkValue(value: string) {
  return parseWhole(value) === undefined ? "Enter a value in whole dollars, 0 or more" : undefined;
}

export function checkProbability(value: string) {
  const percent = parsePercent(value);
  return percent === undefined || percent > 100 ? "Enter a whole number from 0 to 100" : undefined;
}
