import { evenCeil } from "../layout/coordinates.js";
import { AXIS, measureAxis } from "../primitives/axis.jsx";
import { uppercaseText } from "../text/drawable-text.js";
import { wrappingWords } from "../text/line-breaks.js";
import { TYPE_SCALE } from "../text/type-scale.js";
import { labelComparisonKey, requireObject, requiredText } from "./parameter-validation.js";

export const MATRIX_AXIS_TEXT = Object.freeze({ label: 24, end: 20 });

export function matrixAxisSchema() {
  return {
    type: "object",
    properties: {
      label: { type: "string", minLength: 1, maxLength: MATRIX_AXIS_TEXT.label },
      low: { type: "string", minLength: 1, maxLength: MATRIX_AXIS_TEXT.end },
      high: { type: "string", minLength: 1, maxLength: MATRIX_AXIS_TEXT.end },
    },
    required: ["label", "low", "high"],
  };
}

export function validateMatrixAxis(value, field) {
  requireObject(value, field);
  const label = requiredText(value.label, `${field}.label`, { max: MATRIX_AXIS_TEXT.label });
  const low = requiredText(value.low, `${field}.low`, { max: MATRIX_AXIS_TEXT.end });
  const high = requiredText(value.high, `${field}.high`, { max: MATRIX_AXIS_TEXT.end });
  if (labelComparisonKey(low) === labelComparisonKey(high)) throw new TypeError(`${field} must have distinct low and high labels`);
  return { label, low, high };
}

export function measureMatrixAxis(axis, { minLength, measureText }) {
  if (!Number.isFinite(minLength) || minLength <= 0) throw new RangeError("Matrix axis minLength must be positive and finite");
  const nameWidth = Math.ceil(measureText(uppercaseText(axis.label, measureText.language), TYPE_SCALE.eyebrow));
  const ends = [axis.low, axis.high];
  const wordWidth = Math.ceil(Math.max(...ends.flatMap(end => wrappingWords(end).map(word => measureText(word, TYPE_SCALE.small)))));
  const endWidth = Math.ceil(Math.max(...ends.map(end => measureText(end, TYPE_SCALE.small))));
  const shareLength = (nameWidth + 2 * AXIS.nameGap) / (1 - 2 * AXIS.endShare);
  const fullTextLength = nameWidth + 2 * (endWidth + AXIS.nameGap);
  const length = evenCeil(Math.max(minLength, wordWidth / AXIS.endShare, Math.min(shareLength, fullTextLength)) + 2);
  return measureAxis(axis, { length, measureText });
}
