import { decimalIntegerGrid } from "./amount-sum.js";
import { rationalNumber } from "./rational-number.js";

export function segmentBoxRange(first, last, box) {
  if (![first, last].every(point => Array.isArray(point) && point.length === 2 && point.every(Number.isFinite)) || !box || ![box.x, box.y, box.width, box.height].every(Number.isFinite) || box.width < 0 || box.height < 0) throw new TypeError("A segment-box intersection needs finite endpoints and a box with nonnegative dimensions");
  const { values } = decimalIntegerGrid([...first, ...last, box.x, box.y, box.width, box.height]);
  let enter = [0n, 1n], exit = [1n, 1n];
  const compare = (a, b) => a[0] * b[1] - b[0] * a[1];
  for (let axis = 0; axis < 2; axis++) {
    const start = values[axis], delta = values[axis + 2] - start;
    const lower = values[axis + 4], upper = lower + values[axis + 6];
    if (delta === 0n) {
      if (start < lower || start > upper) return null;
      continue;
    }
    const positive = delta > 0n;
    const denominator = positive ? delta : -delta;
    const a = [(positive ? lower - start : start - upper), denominator];
    const b = [(positive ? upper - start : start - lower), denominator];
    if (compare(a, enter) > 0n) enter = a;
    if (compare(b, exit) < 0n) exit = b;
    if (compare(enter, exit) > 0n) return null;
  }
  return [rationalNumber(...enter), rationalNumber(...exit)];
}
