export const COLUMN_KINDS = Object.freeze(["text", "number", "progress"]);
const PROGRESS_VALUE = /^(\d{1,3}(?:\.\d+)?)%$/;

export function progressShare(value) {
  const match = PROGRESS_VALUE.exec(value);
  const percent = match ? Number(match[1]) : Number.NaN;
  return percent >= 0 && percent <= 100 ? percent / 100 : null;
}
