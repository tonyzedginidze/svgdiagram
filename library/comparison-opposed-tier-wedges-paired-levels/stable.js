import React from "react";
import {
  STABLE_RESPONSE_PROPERTIES,
  presentationText,
  presentationInstruction,
  requireKnownFields,
  requireList,
  requiredText,
  requireDistinctText,
} from "svgdiagram-ai/kit";
import {
  layoutDiagram,
  DiagramBody,
} from "./comparison-opposed-tier-wedges-paired-levels.jsx";
export const id = "comparison-opposed-tier-wedges-paired-levels";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
export const systemInstruction =
  "Compare corresponding descriptions at three to five ordered levels using opposed tapered tier fields. Supply beforeLabel and afterLabel up to 24 characters, and levels each with label up to 22 characters, before and after descriptions up to 48 characters. Levels preserve their supplied order on both sides; their labels form the central correspondence. Footnote up to 86 characters clarifies that opposing widths are schematic, not measured contributions. Use for paired support and ownership roles, paired training perspectives or current and future responsibilities at shared levels. Never infer a quantitative tradeoff or progress assessment from taper. " +
  presentationInstruction("that names the paired levels");
const properties = { label: text(22), before: text(48), after: text(48) };
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    beforeLabel: text(24),
    afterLabel: text(24),
    footnote: text(86),
    levels: {
      type: "array",
      minItems: 3,
      maxItems: 5,
      items: {
        type: "object",
        additionalProperties: false,
        properties,
        required: ["label", "before", "after"],
      },
    },
  },
  required: ["beforeLabel", "afterLabel", "footnote", "levels"],
};
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const levels = requireList(value.levels, "levels", {
    min: 3,
    max: 5,
    noun: "levels",
  }).map((s, i) => {
    requireKnownFields(s, `levels[${i}]`, properties);
    return {
      label: requiredText(s.label, `levels[${i}].label`, { max: 22 }),
      before: requiredText(s.before, `levels[${i}].before`, { max: 48 }),
      after: requiredText(s.after, `levels[${i}].after`, { max: 48 }),
    };
  });
  requireDistinctText(
    levels.map((s) => s.label),
    "Level labels",
  );
  const beforeLabel = requiredText(value.beforeLabel, "beforeLabel", {
      max: 24,
    }),
    afterLabel = requiredText(value.afterLabel, "afterLabel", { max: 24 });
  requireDistinctText([beforeLabel, afterLabel], "Perspective names");
  return {
    ...presentationText(value),
    beforeLabel,
    afterLabel,
    footnote: requiredText(value.footnote, "footnote", { max: 86 }),
    levels,
  };
}
export function render(parameters, { measureText }) {
  const layout = layoutDiagram(parameters, measureText);
  return {
    body: React.createElement(DiagramBody, { layout }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}
export default { id, systemInstruction, responseSchema, validate, render };
