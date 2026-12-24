import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredNumber, requiredText } from "svgdiagram-ai/kit";
import { MirroredLyingBarsBody, layoutMirroredLyingBars } from "./chart-isometric-mirrored-lying-bars-label-spine-exact-lengths.jsx";

export const id = "chart-isometric-mirrored-lying-bars-label-spine-exact-lengths";
const LIMITS = Object.freeze({ changes: { min: 3, max: 7 }, aspect: 16, side: 24, value: 1000000000, prefix: 3, suffix: 12 });

export const systemInstruction = `Compare two supplied nonnegative series across three to seven corresponding categories as projected bars lying on a shared plinth, extending in opposite directions from a central spine that carries the category names; both sides share one zero-based length scale, so equal amounts lie at equal lengths. Suits this year against last year by product, two regions by channel, or two segments' answers by question. Give beforeLabel and afterLabel of 1–${LIMITS.side} characters naming the first and second side, such as two years, regions or segments. Give ${LIMITS.changes.min}–${LIMITS.changes.max} changes, each with an aspect of 1–${LIMITS.aspect} characters naming the category and finite before and after amounts from 0 to ${LIMITS.value} for the first and second side, in one common unit. Keep the supplied category order and amounts exactly; never sort without an explicit request, invent values, round amounts or mix incomparable quantities. Optional prefix of 1–${LIMITS.prefix} characters is a supplied common currency symbol or code; optional suffix of 1–${LIMITS.suffix} characters is the supplied common unit or magnitude. Never invent numbers, percentages, amounts or dates. ${presentationInstruction("that names the compared measure")}`;

const changeProperties = {
  aspect: { type: "string", minLength: 1, maxLength: LIMITS.aspect },
  before: { type: "number", minimum: 0, maximum: LIMITS.value },
  after: { type: "number", minimum: 0, maximum: LIMITS.value },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    beforeLabel: { type: "string", minLength: 1, maxLength: LIMITS.side },
    afterLabel: { type: "string", minLength: 1, maxLength: LIMITS.side },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    changes: {
      type: "array",
      minItems: LIMITS.changes.min,
      maxItems: LIMITS.changes.max,
      items: { type: "object", additionalProperties: false, properties: changeProperties, required: ["aspect", "before", "after"] },
    },
  },
  required: ["beforeLabel", "afterLabel", "changes"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  const beforeLabel = requiredText(value.beforeLabel, "beforeLabel", { max: LIMITS.side });
  const afterLabel = requiredText(value.afterLabel, "afterLabel", { max: LIMITS.side });
  requireDistinctText([beforeLabel, afterLabel], "Side names");
  const changes = requireList(value.changes, "changes", { ...LIMITS.changes, noun: "categories" }).map((change, index) => {
    const field = `changes[${index}]`;
    requireObject(change, field);
    requireKnownFields(change, field, changeProperties);
    return {
      aspect: requiredText(change.aspect, `${field}.aspect`, { max: LIMITS.aspect }),
      before: requiredNumber(change.before, `${field}.before`, { min: 0, max: LIMITS.value }),
      after: requiredNumber(change.after, `${field}.after`, { min: 0, max: LIMITS.value }),
    };
  });
  requireDistinctText(changes.map((change) => change.aspect), "Categories");
  return { ...presentationText(value), beforeLabel, afterLabel, ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }), changes };
}

export function render({ title, subtext, ...chart }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutMirroredLyingBars(chart, measureText, options, localize);
  return { body: React.createElement(MirroredLyingBarsBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
