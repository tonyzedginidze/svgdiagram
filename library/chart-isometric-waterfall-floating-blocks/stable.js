import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { FloatingWaterfallBody, layoutFloatingWaterfall, runningLevels } from "./chart-isometric-waterfall-floating-blocks.jsx";

export const id = "chart-isometric-waterfall-floating-blocks";

const LIMITS = Object.freeze({ changes: { min: 2, max: 6 }, label: 16, totalLabel: 16, prefix: 3, suffix: 12 });

export const systemInstruction =
  `Show how one supplied opening total of zero or more and ${LIMITS.changes.min}–${LIMITS.changes.max} ordered signed changes produce a closing total, drawn as solid blocks: the totals stand on a floor and each change floats at the running total. ` +
  "Suits cash, revenue, headcount or budget bridges. The renderer computes every running total and the closing total; every running total must stay at zero or above. Keep the supplied order and values exactly; never invent balancing changes, sort, round or mix incomparable quantities. " +
  `Changes have distinct labels of 1–${LIMITS.label} characters and finite signed values. Give distinct beforeLabel and afterLabel of 1–${LIMITS.totalLabel} characters naming the opening and closing totals in the request's own terms and language, such as Opening and Closing or 2025 and 2026. ` +
  `Optional prefix of 1–${LIMITS.prefix} characters is a supplied common currency symbol or code; optional suffix of 1–${LIMITS.suffix} characters is the supplied common unit or magnitude; omit unknown units. Never invent numbers. ` +
  presentationInstruction("that names the bridged total");

const changeProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", description: "The supplied signed change added to the running total, in the common unit." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    value: { type: "number", minimum: 0, description: "The supplied opening total before applying any changes. The renderer derives the closing total; do not put it here." },
    changes: {
      type: "array",
      minItems: LIMITS.changes.min,
      maxItems: LIMITS.changes.max,
      items: { type: "object", additionalProperties: false, properties: changeProperties, required: ["label", "value"] },
    },
    beforeLabel: { type: "string", minLength: 1, maxLength: LIMITS.totalLabel },
    afterLabel: { type: "string", minLength: 1, maxLength: LIMITS.totalLabel },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
  },
  required: ["value", "changes", "beforeLabel", "afterLabel"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const changes = requireList(value.changes, "changes", { ...LIMITS.changes, noun: "changes" }).map((change, index) => {
    const field = `changes[${index}]`;
    requireObject(change, field);
    requireKnownFields(change, field, changeProperties);
    return { label: requiredText(change.label, `${field}.label`, { max: LIMITS.label }), value: requiredNumber(change.value, `${field}.value`) };
  });
  const content = {
    value: requiredNumber(value.value, "value", { min: 0 }),
    changes,
    beforeLabel: requiredText(value.beforeLabel, "beforeLabel", { max: LIMITS.totalLabel }),
    afterLabel: requiredText(value.afterLabel, "afterLabel", { max: LIMITS.totalLabel }),
  };
  requireDistinctText(changes.map((change) => change.label), "change labels");
  requireDistinctText([content.beforeLabel, content.afterLabel], "total labels");
  runningLevels(content).forEach((level, index) => requiredNumber(level, `running total after changes[${index}]`, { min: 0 }));
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return { ...presentationText(value), ...content, ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }) };
}

export function render({ title, subtext, ...chart }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutFloatingWaterfall(chart, measureText, options, localize);
  return { body: React.createElement(FloatingWaterfallBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
