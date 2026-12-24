import React from "react";
import {
  englishLabels,
  PLOT_STYLE_OPTIONS,
  NUMERIC_AXIS_SCHEMA,
  STABLE_RESPONSE_PROPERTIES,
  validNumericAxis,
  requiredNumber,
  requiredText,
  requireObject,
  requireList,
  requireDistinctText,
  presentationText,
  presentationInstruction,
} from "svgdiagram-ai/kit";
import {
  SlopeBody,
  layoutSlope,
} from "./slope-two-periods-direct-value-labels.jsx";
export const id = "slope-two-periods-direct-value-labels";
export const systemInstruction = `Compare one to eight supplied categories at exactly two periods on one common numeric measure. Give axis with label of 1–24 and optional unit of 1–12 characters, distinct beforeLabel and afterLabel of 1–24, and changes with distinct aspect of 1–28, finite before and after numbers. Preserve periods, values, category names and supplied order. Endpoints sit at their true numeric heights; nearby labels may move with leaders. Never infer favorability, causation, missing measurements or quantities. Crossing lines show relative position changes, not intermediate observations. ${presentationInstruction("that names the two-period comparison")}`;
export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    axis: NUMERIC_AXIS_SCHEMA,
    beforeLabel: { type: "string", minLength: 1, maxLength: 24 },
    afterLabel: { type: "string", minLength: 1, maxLength: 24 },
    changes: {
      type: "array",
      minItems: 1,
      maxItems: 8,
      items: {
        type: "object",
        properties: {
          aspect: { type: "string", minLength: 1, maxLength: 28 },
          before: { type: "number" },
          after: { type: "number" },
        },
        required: ["aspect", "before", "after"],
      },
    },
  },
  required: ["axis", "beforeLabel", "afterLabel", "changes"],
};
export const options = {
  ...PLOT_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};
export function validate(v) {
  requireObject(v, "parameters");
  const beforeLabel = requiredText(v.beforeLabel, "beforeLabel", { max: 24 }),
    afterLabel = requiredText(v.afterLabel, "afterLabel", { max: 24 });
  requireDistinctText([beforeLabel, afterLabel], "period labels");
  requireList(v.changes, "changes", { min: 1, max: 8, noun: "comparisons" });
  const changes = v.changes.map((r, i) => {
    requireObject(r, `changes[${i}]`);
    return {
      aspect: requiredText(r.aspect, `changes[${i}].aspect`, { max: 28 }),
      before: requiredNumber(r.before, `changes[${i}].before`),
      after: requiredNumber(r.after, `changes[${i}].after`),
    };
  });
  requireDistinctText(
    changes.map((r) => r.aspect),
    "changes[].aspect",
  );
  return {
    ...presentationText(v),
    axis: validNumericAxis(v.axis, "axis"),
    beforeLabel,
    afterLabel,
    changes,
  };
}
export function render({ title, subtext, ...v }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSlope(v, measureText, options, localize);
  return {
    body: React.createElement(SlopeBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}
export default {
  id,
  systemInstruction,
  responseSchema,
  options,
  validate,
  render,
};
