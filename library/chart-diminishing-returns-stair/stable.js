import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { DiminishingStairBody, layoutDiminishingStair } from "./chart-diminishing-returns-stair.jsx";

export const id = "chart-diminishing-returns-stair";
const LIMITS = Object.freeze({ values: { min: 3, max: 7 }, unit: 12, valueLabel: 28, amount: 1e9, minimumReturn: 100 });
export const systemInstruction = `Show equal increments of spend as the equal runs of a projected staircase, each step rising by the outcome that increment added, so diminishing marginal returns show as thinning steps against a minimum return. Use for added media spend against incremental revenue, sales hires against gross margin, discount rounds against profit, or capacity added against contribution. Give one common monetary unit up to ${LIMITS.unit} characters shared by spend and outcome; the spend of one increment, greater than 0; a label up to ${LIMITS.valueLabel} characters naming the outcome; the minimum marginal return worth continuing as a ratio of outcome gained to spend, greater than 0 (1 means break-even); and ${LIMITS.values.min} to ${LIMITS.values.max} values, the cumulative outcome after each successive increment, starting from zero before the first, never decreasing, from 0 to ${LIMITS.amount.toLocaleString("en-US")}. Use only supplied numbers; never invent spend, outcomes or the minimum return. Gains, returns and the stop point derive from the supplied values. ${presentationInstruction("that names what the added spend buys")}`;

export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    spend: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.amount },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    minimumReturn: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.minimumReturn },
    values: {
      type: "array", minItems: LIMITS.values.min, maxItems: LIMITS.values.max,
      items: { type: "number", minimum: 0, maximum: LIMITS.amount },
    },
  },
  required: ["unit", "spend", "valueLabel", "minimumReturn", "values"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

function positive(value, field, max) {
  const number = requiredNumber(value, field, { min: 0, max });
  if (!(number > 0)) throw new TypeError(`${field} must be greater than 0`);
  return number;
}

export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const values = requireList(input.values, "values", { ...LIMITS.values, noun: "values" })
    .map((value, index) => requiredNumber(value, `values[${index}]`, { min: 0, max: LIMITS.amount }));
  values.forEach((value, index) => {
    if (index && value < values[index - 1]) throw new TypeError(`values[${index}] must not be below values[${index - 1}]: the cumulative outcome never falls`);
  });
  if (!(values[values.length - 1] > 0)) throw new TypeError("At least one increment must add a positive outcome");
  return {
    ...presentationText(input),
    unit: requiredText(input.unit, "unit", { max: LIMITS.unit }),
    spend: positive(input.spend, "spend", LIMITS.amount),
    valueLabel: requiredText(input.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    minimumReturn: positive(input.minimumReturn, "minimumReturn", LIMITS.minimumReturn),
    values,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutDiminishingStair(parameters, measureText, options, localize);
  return { body: React.createElement(DiminishingStairBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
