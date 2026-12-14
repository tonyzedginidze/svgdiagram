import { decimalIntegerGrid } from "./amount-sum.js";
import { rationalNumber } from "./rational-number.js";

export function sampleQuantile(sorted, portion) {
  if (!Array.isArray(sorted) || !sorted.length) throw new TypeError("A sample quantile needs at least one sorted value");
  for (let i = 0; i < sorted.length; i++) {
    if (!Number.isFinite(sorted[i]) || sorted[i] < sorted[i - 1]) throw new TypeError("Sample quantile values must be finite and sorted");
  }
  if (!Number.isFinite(portion) || portion < 0 || portion > 1) throw new RangeError("A sample quantile portion must be from 0 to 1");

  const [portionNumerator, denominator] = decimalIntegerGrid([portion, 1]).values;
  const rankNumerator = portionNumerator * BigInt(sorted.length - 1);
  const lower = Number(rankNumerator / denominator);
  const remainder = rankNumerator % denominator;
  if (remainder === 0n) return sorted[lower];

  const { values: [low, high], exponent } = decimalIntegerGrid([sorted[lower], sorted[lower + 1]]);
  return rationalNumber(low * (denominator - remainder) + high * remainder, denominator, exponent);
}
