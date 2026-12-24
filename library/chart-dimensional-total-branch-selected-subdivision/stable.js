import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  equalAmountSums,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requirePercentageTotal,
  requiredExactText,
  requiredNumber,
  requiredText,
  sumAmounts,
} from "svgdiagram-ai/kit";
import { BudgetTreeBody, layoutBudgetTree } from "./chart-dimensional-total-branch-selected-subdivision.jsx";

export const id = "chart-dimensional-total-branch-selected-subdivision";
const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const partProperties = { label: text(22), value: { type: "number", exclusiveMinimum: 0 } };
const parts = { type: "array", minItems: 2, maxItems: 4, items: {
  type: "object", additionalProperties: false, properties: partProperties, required: ["label", "value"],
} };
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, totalLabel: text(24), segments: parts,
    breakdownOf: text(22), breakdown: parts, prefix: text(3), suffix: text(12) },
  required: ["totalLabel", "segments", "breakdownOf", "breakdown"],
};
export const systemInstruction = `Show a familiar quantitative allocation tree as one coherent front-facing branching solid. The derived whole splits into two to four supplied parts; exactly one selected part alone continues into two to four complete supplied sub-parts, while the other parts truly terminate. Suitable for budget to departments to one department's costs, revenue to regions to one region's markets, or headcount to functions to one function's teams. totalLabel names the derived whole in up to 24 characters. segments and breakdown each contain two to four distinct labels up to 22 characters and finite strictly positive values in one identical absolute quantity, unit, magnitude and period. breakdownOf is the exact label of one segment; the breakdown must sum exactly to that segment's supplied amount. Preserve each source array's order and all amounts. Never infer missing children, fill residuals, invent a balancing amount, normalize values, round sums into agreement or treat unexpanded leaves as an independent downstream margin. Vertical front thickness uses one exact common amount scale through both branching levels; branch reach, gaps and material depth carry no data. This composition supports positive parts only; zero, negative, omitted and unrepresentably tiny amounts reject instead of receiving invented visible branches. Labels must fit their actual owned fronts without shrinking text, hiding words or inflating thickness. Optional prefix of 1–3 characters and suffix of 1–12 characters preserve the supplied common unit and magnitude. Literal % requires segments to total exactly 100 and no prefix; child amounts are percentages of the whole, never renormalized percentages of their parent. ${presentationInstruction("that identifies the shared measure and illustrative or reported status")}`;
export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish, accent: { type: "color", label: "Allocation tree", optional: true } };

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const readParts = field => {
    const parts = requireList(value[field], field, { min: 2, max: 4 }).map((part, index) => {
      const name = `${field}[${index}]`;
      requireKnownFields(part, name, partProperties);
      return { label: requiredExactText(part.label, `${name}.label`, { max: 22 }),
        value: requiredNumber(part.value, `${name}.value`, { min: 0 }) };
    });
    if (parts.some(part => part.value <= 0)) throw new TypeError(`${field} must contain strictly positive amounts`);
    requireDistinctText(parts.map(part => part.label), `${field} labels`);
    return parts;
  };
  const segments = readParts("segments"), breakdown = readParts("breakdown");
  const breakdownOf = requiredExactText(value.breakdownOf, "breakdownOf", { max: 22 });
  const selected = segments.find(part => part.label === breakdownOf);
  if (!selected) throw new TypeError("breakdownOf must exactly match one supplied segment label");
  if (!equalAmountSums(breakdown.map(part => part.value), [selected.value])) {
    throw new TypeError("The complete breakdown must sum exactly to its selected parent's amount");
  }
  const total = sumAmounts(segments.map(part => part.value));
  if (!Number.isFinite(total)) throw new TypeError("The whole must remain finite in the supplied common unit");
  const prefix = optionalUnit(value.prefix, "prefix", { max: 3 }), suffix = optionalUnit(value.suffix, "suffix", { max: 12 });
  if (suffix === "%") {
    if (prefix !== undefined) throw new TypeError("Percentage allocations must omit a currency prefix");
    requirePercentageTotal(segments.map(part => part.value), "segments");
  }
  return { ...presentationText(value), totalLabel: requiredText(value.totalLabel, "totalLabel", { max: 24 }),
    segments, breakdownOf, breakdown, ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }) };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBudgetTree(parameters, measureText, options, localize);
  return { body: React.createElement(BudgetTreeBody, { layout, options }), width: layout.width, height: layout.height,
    text: presentationText(parameters) };
}
export default { id, responseSchema, systemInstruction, options, validate, render };
