// The checks every primitive runs on its props, so each kind of mistake reads the same whichever primitive caught it.
// what names the primitive and its prop as the caller writes them, such as "Badge shape" or "Connector lineWidth".
import { HEX_COLOR } from "../color/hex-color.js";
import { resolveIcon } from "../icons/icon-sets.js";
import { generatedIconId } from "../icons/icon-correction.js";
import { roundCoordinate } from "../layout/coordinates.js";
import { DASHES } from "./lines.js";

export function requireColor(value, what) {
  if (typeof value !== "string" || !value.trim()) throw new TypeError(`${what} must be a non-empty color`);
}

// Colors a primitive derives other colors from (a tint, a shade, a finish, a darker border) must be #rgb or #rrggbb.
export function requireHexColors(values, what) {
  if (!values.every((value) => typeof value === "string" && HEX_COLOR.test(value))) throw new TypeError(`${what} must be #rgb or #rrggbb`);
}

export function requireOneOf(value, choices, what) {
  if (!choices.includes(value)) throw new RangeError(`Unsupported ${what}: ${value}. Expected one of: ${choices.join(", ")}`);
}

// what names the primitive alone, such as "Badge". Every coordinate in position ({ x, y }, or { x1, y1, x2, y2 }) must be
// finite; the position comes back rounded to hundredths, so callers can pass derived coordinates such as a point on a
// circle minus a radius.
export function requirePosition(position, what) {
  if (!Object.values(position).every(Number.isFinite)) throw new RangeError(`${what} needs a finite position (${Object.keys(position).join(", ")})`);
  return Object.fromEntries(Object.entries(position).map(([key, value]) => [key, roundCoordinate(value)]));
}

export function requirePositive(value, what) {
  if (!Number.isFinite(value) || value <= 0) throw new RangeError(`${what} must be a positive finite number`);
}

export function requireNonNegative(value, what) {
  if (!Number.isFinite(value) || value < 0) throw new RangeError(`${what} must be a non-negative finite number`);
}

// A count or an ordinal: a whole number from min to max (max optional).
export function requireWholeNumber(value, { min, max = Infinity }, what) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`${what} must be a whole number ${max === Infinity ? `of at least ${min}` : `from ${min} to ${max}`}`);
  }
}

// A corner radius: a non-negative number, or "full" for a fully round end.
export function requireRadius(value, what) {
  if (value !== "full" && !(Number.isFinite(value) && value >= 0)) throw new RangeError(`${what} must be a non-negative finite number or "full"`);
}

export function requireBoolean(value, what) {
  if (typeof value !== "boolean") throw new TypeError(`${what} must be true or false`);
}

export function requireOpacity(value, what) {
  if (!Number.isFinite(value) || value <= 0 || value > 1) throw new RangeError(`${what} must be above 0 and at most 1`);
}

// A non-empty string, returned trimmed.
export function requireText(value, what) {
  if (typeof value !== "string" || !value.trim()) throw new TypeError(`${what} must be a non-empty string`);
  return value.trim();
}

// A label set inside a sized shape (a step number, a letter): 1 to maxLength characters once trimmed, returned trimmed.
export function requireShortLabel(value, maxLength, what) {
  const label = typeof value === "string" ? value.trim() : "";
  if (!label || label.length > maxLength) throw new TypeError(`${what} must be 1–${maxLength} non-whitespace characters`);
  return label;
}

// A registered icon, returned resolved; the error names the primitive and prop that took it.
export function requireIcon(icon, what) {
  try {
    return resolveIcon(generatedIconId(icon));
  } catch (error) {
    throw new error.constructor(`${what}: ${error.message}`);
  }
}

// A measured layout passed to the component that draws it: an object carrying every field the measure function returns
// that the component reads. from names the measure function, such as "measurePill".
export function requireMeasured(value, fields, what, from) {
  if (!value || typeof value !== "object" || !fields.every((field) => value[field] !== undefined)) throw new TypeError(`${what} must come from ${from}`);
}

const DASH_ARRAY = /^\d+(\.\d+)?(\s+\d+(\.\d+)?)*$/;

// The dasharray of a dash prop (a DASHES preset or a dasharray), or undefined when there is none.
export function dashPattern(dash, what) {
  if (dash === undefined) return undefined;
  const pattern = DASHES[dash] ?? dash;
  if (typeof pattern !== "string" || !DASH_ARRAY.test(pattern.trim()) || !pattern.trim().split(/\s+/).some(Number)) {
    throw new RangeError(`${what} must be one of ${Object.keys(DASHES).join(", ")} or a dasharray of non-negative numbers`);
  }
  return pattern.trim();
}
