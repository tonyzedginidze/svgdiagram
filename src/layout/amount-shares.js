import { decimalText } from "../text/amount-format.js";

const SHARE_UNITS = 1000;

// Each part's share of the whole, from values scaled by the peak to avoid overflow.
export function sharesOf(values) {
  const peak = Math.max(...values);
  const scaled = values.map((value) => value / peak);
  const total = scaled.reduce((sum, value) => sum + value, 0);
  return scaled.map((value) => value / total);
}

// Source amounts as shares in tenths of a percent, adding up to the whole by the largest-remainder rule.
// Positive amounts rounded below a tenth read "<0.1%"; a rounded whole with another positive part reads ">99.9%".
// Test for a remainder on the original amounts because a ratio can round to one at extreme magnitudes.
export function shareTexts(values, language) {
  const exact = sharesOf(values).map((share) => share * SHARE_UNITS);
  const tenths = exact.map(Math.floor);
  const missing = Math.round(exact.reduce((sum, value) => sum + value, 0)) - tenths.reduce((sum, value) => sum + value, 0);
  exact.map((value, index) => ({ index, remainder: value - tenths[index] })).sort((a, b) => b.remainder - a.remainder || a.index - b.index).slice(0, missing).forEach(({ index }) => { tenths[index] += 1; });
  const hasRemainder = values.filter((value) => value > 0).length > 1;
  const percentages = tenths.map((value, index) => {
    if (values[index] === 0) return "0%";
    if (value === 0) return "<0.1%";
    if (value === SHARE_UNITS && hasRemainder) return ">99.9%";
    return `${(value / 10).toFixed(1)}%`;
  });
  return percentages.map(text => decimalText(text, language));
}

// One whole count's share of another in tenths of a percent, rounded half up exactly with integers; a positive share
// never reads as zero, an incomplete one never reads as complete, zero stays 0%, and a share of nothing is undefined
// ("–").
export function countShareText(part, whole, language) {
  return decimalText(countPercentage(part, whole), language);
}

function countPercentage(part, whole) {
  if (!whole) return "–";
  if (!part) return "0%";
  if (part === whole) return "100%";
  const tenths = Number((2000n * BigInt(part) + BigInt(whole)) / (2n * BigInt(whole)));
  if (tenths === 0) return "<0.1%";
  if (tenths === 1000) return ">99.9%";
  return `${(tenths / 10).toFixed(1)}%`;
}
