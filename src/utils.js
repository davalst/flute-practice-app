// Shared safety utilities for persistence and data export.

/**
 * Safely read and parse a JSON value from localStorage.
 *
 * A malformed value (from corruption, another script on the same origin, or
 * manual tampering) would otherwise make JSON.parse throw inside a useState
 * initializer and take down the entire app render. This isolates that failure
 * and falls back to a known-good default instead.
 */
export function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed = JSON.parse(raw);
    if (parsed === null || parsed === undefined) return fallback;
    // Guard against a stored value whose shape doesn't match the default
    // (e.g. an object expected but a string/number found) which could break
    // downstream property access.
    if (typeof parsed !== typeof fallback) return fallback;
    return parsed;
  } catch {
    console.warn(`Ignoring corrupt localStorage value for "${key}"`);
    return fallback;
  }
}

/**
 * Read a stored numeric value, returning a fallback when it's missing or not a
 * finite number (guards against tampered/corrupt timer values yielding NaN).
 */
export function loadNumber(key, fallback = 0) {
  const raw = localStorage.getItem(key);
  if (raw === null) return fallback;
  const value = parseInt(raw, 10);
  return Number.isFinite(value) ? value : fallback;
}

/**
 * Parse a stored date string, returning null when the value is missing or not
 * a valid date rather than propagating an Invalid Date (which turns every
 * downstream day/week calculation into NaN).
 */
export function loadDate(key) {
  const raw = localStorage.getItem(key);
  if (raw === null) return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Neutralize spreadsheet formula/CSV injection (CWE-1236).
 *
 * A cell whose text begins with =, +, -, @, or a control character is treated
 * as a formula by Excel/Google Sheets/LibreOffice. Since practice notes are
 * free-form user text that ends up in exported CSVs, prefix any such cell with
 * a single quote so the spreadsheet renders it as literal text, then quote and
 * escape it for CSV.
 */
export function csvCell(value) {
  let text = value == null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
}
