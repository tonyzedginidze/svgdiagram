import { sumAmounts } from "../layout/amount-sum.js";
import { DESIGN_STYLE_OPTIONS } from "./design-styles.js";
import {
  requiredText,
  requireObject,
  optionalUnit,
} from "./parameter-validation.js";

export const PLOT_STYLE_OPTIONS = Object.freeze(
  Object.fromEntries(
    ["cardShape", "typography", "spacing", "colors", "palette"].map((key) => [
      key,
      DESIGN_STYLE_OPTIONS[key],
    ]),
  ),
);
export const NUMERIC_AXIS_SCHEMA = Object.freeze({
  type: "object",
  properties: {
    label: { type: "string", minLength: 1, maxLength: 24 },
    unit: { type: "string", minLength: 1, maxLength: 12 },
  },
  required: ["label"],
});

export function requiredNumber(
  value,
  field,
  { min = -Infinity, max = Infinity, integer = false } = {},
) {
  if (
    !Number.isFinite(value) ||
    value < min ||
    value > max ||
    (integer && !Number.isSafeInteger(value))
  )
    throw new TypeError(
      `${field} must be a finite ${integer ? "safe integer" : "number"} between ${min} and ${max}`,
    );
  return value;
}

export function validNumericAxis(value, field) {
  requireObject(value, field);
  const unit = optionalUnit(value.unit, `${field}.unit`, { max: 12 });
  return {
    label: requiredText(value.label, `${field}.label`, { max: 24 }),
    ...(unit !== undefined && { unit }),
  };
}

export function requirePercentageTotal(values, field) {
  if (Math.abs(sumAmounts(values) - 100) > 100 * Number.EPSILON * values.length) {
    throw new TypeError(`${field} must total 100; do not change supplied shares`);
  }
}
