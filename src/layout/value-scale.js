export function valuePosition(value, min, max) {
  if (![value, min, max].every(Number.isFinite) || min > max) throw new TypeError("A scale position needs a finite ordered domain and value");
  if (min === max) return 0;
  const range = max - min;
  return Number.isFinite(range) ? (value - min) / range : (value / 2 - min / 2) / (max / 2 - min / 2);
}

function niceStep(rawStep) {
  const [coefficient, power] = rawStep.toExponential().split("e");
  const exponent = Number(power), fraction = Number(coefficient);
  const factor = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10;
  return { value: Math.max(Number.MIN_VALUE, Number(`${factor}e${exponent}`)), factor, exponent };
}

function interpolate(min, max, fraction) {
  if (fraction === 0) return min;
  if (fraction === 1) return max;
  const span = max - min;
  return Number.isFinite(span) ? min + span * fraction : min * (1 - fraction) + max * fraction;
}

// Round decimal ticks when that grid is representable; otherwise retain the finite domain and its distinct samples.
export function valueScale(values, { ticks }) {
  if (!Array.isArray(values) || !values.length || values.some((value) => !Number.isFinite(value))) {
    throw new TypeError("A value scale needs at least one finite number");
  }
  if (!Number.isInteger(ticks) || ticks < 2 || ticks > 100) throw new TypeError("A value scale needs 2–100 ticks");
  let lowest = Math.min(...values), highest = Math.max(...values);
  const span = highest - lowest;
  const rawStep = highest === lowest
    ? (Math.abs(highest) * 0.2 || (highest === 0 ? 1 : Number.MIN_VALUE)) / (ticks - 1)
    : Number.isFinite(span) ? span / (ticks - 1) : highest / (ticks - 1) - lowest / (ticks - 1);
  const step = niceStep(Math.min(Number.MAX_VALUE, Math.max(Number.MIN_VALUE, rawStep)));
  if (lowest === highest) {
    lowest = Math.max(-Number.MAX_VALUE, lowest - step.value);
    highest = Math.min(Number.MAX_VALUE, highest + step.value);
  }
  const first = Math.floor(lowest / step.value), last = Math.ceil(highest / step.value);
  let marks = [];
  if (Number.isSafeInteger(first * step.factor) && Number.isSafeInteger(last * step.factor) && last - first <= ticks + 2) {
    marks = Array.from({ length: last - first + 1 }, (_, index) => Number(`${(first + index) * step.factor}e${step.exponent}`));
  }
  if (marks.length < 2 || marks.some((value) => !Number.isFinite(value)) || marks[0] > lowest || marks.at(-1) < highest) {
    marks = Array.from({ length: ticks }, (_, index) => interpolate(lowest, highest, index / (ticks - 1)));
  }
  marks = [...new Set(marks)];
  const min = marks[0], max = marks.at(-1);
  const position = (value) => valuePosition(value, min, max);
  const minimumLength = (sizes, gap) => Math.max(...sizes.slice(1).map((size, index) =>
    ((sizes[index] + size) / 2 + gap) / (position(marks[index + 1]) - position(marks[index]))));
  return { ticks: marks, min, max, position, minimumLength };
}
