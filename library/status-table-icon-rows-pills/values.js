export const COLUMN_KINDS = Object.freeze(["text", "number", "progress"]);
const PROGRESS_VALUE = /^(\d{1,3}(?:[.,]\d+)?)[ \u00a0\u202f]?%$/;

export function progressShare(value) {
  const match = PROGRESS_VALUE.exec(value);
  const percent = match ? Number(match[1].replace(",", ".")) : Number.NaN;
  return percent >= 0 && percent <= 100 ? percent / 100 : null;
}
