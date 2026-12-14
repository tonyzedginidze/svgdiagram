import { decimalSum } from "./amount-sum.js";

import { rationalNumber } from "./rational-number.js";

// Keep decimal line equality and range membership exact; only drawing coordinates become binary Numbers.
export function intersectAmountLines(first, second, { start, end }) {
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= end) throw new TypeError("Amount line bounds need increasing safe integers");
  const parts = [first.intercept, first.slope, second.intercept, second.slope].map((value) => decimalSum([value]));
  const exponent = Math.min(...parts.map((part) => part.exponent));
  const [firstIntercept, firstSlope, secondIntercept, secondSlope] = parts.map((part) => part.coefficient * 10n ** BigInt(part.exponent - exponent));
  let numerator = secondIntercept - firstIntercept;
  let denominator = firstSlope - secondSlope;
  if (denominator === 0n) return { kind: numerator === 0n ? "identical" : "parallel" };
  if (denominator < 0n) { numerator = -numerator; denominator = -denominator; }
  if (numerator < BigInt(start) * denominator) return { kind: "before" };
  if (numerator > BigInt(end) * denominator) return { kind: "after" };
  const quantity = rationalNumber(numerator, denominator);
  if ((quantity === start && numerator !== BigInt(start) * denominator) || (quantity === end && numerator !== BigInt(end) * denominator)) throw new RangeError("Amount line intersection is too close to a boundary to represent its separate position");
  return { kind: "crossing", quantity, value: rationalNumber(firstIntercept * denominator + firstSlope * numerator, denominator, exponent) };
}
