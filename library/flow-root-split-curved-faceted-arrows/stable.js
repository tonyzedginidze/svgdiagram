import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, equalAmountSums, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields,
  requireList, requireObject, requiredNumber, requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { RootSplitArrowsBody, layoutRootSplitArrows } from "./flow-root-split-curved-faceted-arrows.jsx";

export const id = "flow-root-split-curved-faceted-arrows";

const LIMITS = Object.freeze({ parts: { min: 3, max: 6 }, sourceLabel: 24, label: 28, description: 72, unit: 16, maxValue: 1e12, minShare: 0.05 });

export const systemInstruction = `Show one whole as a root splitting into ${LIMITS.parts.min} to ${LIMITS.parts.max} solid curved arrows that fan upward and outward, each shaft as wide as its share of the whole and ending in a faceted arrowhead with its label. Use for a budget split into allocations, web traffic split by source, revenue split by product line, a headcount split by team, or survey responses split by theme.
Give sourceLabel, 1 to ${LIMITS.sourceLabel} characters naming the whole at the root (such as Marketing budget or Site visits), and total, the supplied amount of that whole. Give the parts in the request's order, drawn left to right, each with a distinct label of 1 to ${LIMITS.label} characters, its supplied value and a description of 1 to ${LIMITS.description} characters saying specifically what that part covers. The values must add up to exactly total, and each must be at least ${LIMITS.minShare * 100}% of total to show as an arrow. Give unit only when the request supplies a common unit (such as USD K, %, visits or FTE). Shares are derived from the values.
Copy every supplied number exactly; never invent amounts, parts or units, and never round them to make the totals agree.
${presentationInstruction("that names the whole and how it splits")}`;

const partProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.maxValue, description: "This part's supplied positive amount, in the same unit as total." },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    sourceLabel: { type: "string", minLength: 1, maxLength: LIMITS.sourceLabel, description: "Name of the whole at the root of the arrows." },
    total: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.maxValue, description: "The supplied amount of the whole, which the part values add up to exactly." },
    unit: { type: "string", maxLength: LIMITS.unit, description: "The supplied common unit of total and the values. Omit when none is supplied." },
    parts: {
      type: "array", minItems: LIMITS.parts.min, maxItems: LIMITS.parts.max,
      items: { type: "object", additionalProperties: false, properties: partProperties, required: ["label", "value", "description"] },
    },
  },
  required: ["sourceLabel", "total", "parts"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validPart(part, index) {
  const path = `parts[${index}]`;
  requireObject(part, path);
  requireKnownFields(part, path, partProperties);
  return {
    label: requiredText(part.label, `${path}.label`, { max: LIMITS.label }),
    value: requiredNumber(part.value, `${path}.value`, { min: Number.MIN_VALUE, max: LIMITS.maxValue }),
    description: requiredText(part.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const sourceLabel = requiredText(value.sourceLabel, "sourceLabel", { max: LIMITS.sourceLabel });
  const total = requiredNumber(value.total, "total", { min: Number.MIN_VALUE, max: LIMITS.maxValue });
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  const parts = requireList(value.parts, "parts", { ...LIMITS.parts, noun: "parts" }).map(validPart);
  requireDistinctText([sourceLabel, ...parts.map((part) => part.label)], "sourceLabel and part labels");
  const values = parts.map((part) => part.value);
  if (!equalAmountSums(values, [total])) throw new TypeError(`part values add up to ${sumAmounts(values)}, not total (${total}); they must add up to exactly total`);
  parts.forEach((part, index) => {
    if (part.value < total * LIMITS.minShare) throw new TypeError(`parts[${index}].value must be at least ${LIMITS.minShare * 100}% of total (${total}) to show as an arrow; received ${part.value}`);
  });
  return { ...presentationText(value), sourceLabel, total, ...(unit !== undefined && { unit }), parts };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRootSplitArrows(parameters, measureText, options, localize);
  return { body: React.createElement(RootSplitArrowsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
