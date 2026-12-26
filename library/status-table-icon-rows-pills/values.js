import { percentageValue } from "svgdiagram-ai/kit";

export const COLUMN_KINDS = Object.freeze(["text", "number", "progress"]);

export function progressShare(value) {
  const percent = percentageValue(value);
  return percent !== null && percent <= 100 ? percent / 100 : null;
}
