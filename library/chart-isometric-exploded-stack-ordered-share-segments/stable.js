import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requirePercentageTotal, requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { ExplodedStackBody, layoutExplodedStack } from "./chart-isometric-exploded-stack-ordered-share-segments.jsx";

export const id = "chart-isometric-exploded-stack-ordered-share-segments";
const LIMITS = Object.freeze({ segments: { min: 2, max: 7 }, label: 28, prefix: 3, suffix: 12, totalLabel: 20 });

export const systemInstruction = `Show one whole built up from two to seven ordered parts as a single isometric tower split into floating segments: the first part sits at the bottom and each next part stacks above it, every segment's height is exactly proportional to its part on one scale, the small even gaps between segments carry no data, and each part's name, exact value and rounded share stand upright in a column beside the tower with a leader to its own segment. Use it when the stacking order means something: a price built up from cost, margin and tax, the cost of a product from materials to shipping, the time budget of a process from intake to delivery, revenue built up from base to expansion. Give segments in that order, first part first, with distinct labels of 1–${LIMITS.label} characters and a finite numeric value above zero, all in one common quantity and unit. Preserve supplied order and values exactly; never invent quantities, round source numbers, reorder parts or add an Other part. Optional prefix of 1–${LIMITS.prefix} characters is the supplied common currency marker; optional suffix of 1–${LIMITS.suffix} characters is the common unit or magnitude. Optional totalLabel of 1–${LIMITS.totalLabel} characters names the sum and shows it above the tower: give it only for amounts that add up meaningfully, such as money, time or counts. When the values are percentages that total exactly 100, give the suffix % and no prefix or totalLabel. Unrelated rates, partial percentage totals and mixed quantities are not one whole. Omit any unspecified content field. Never invent numbers, percentages, amounts or dates. ${presentationInstruction("that names the whole")}`;

const segmentProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "number", exclusiveMinimum: 0 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    totalLabel: { type: "string", minLength: 1, maxLength: LIMITS.totalLabel },
    segments: {
      type: "array",
      minItems: LIMITS.segments.min,
      maxItems: LIMITS.segments.max,
      items: { type: "object", additionalProperties: false, properties: segmentProperties, required: ["label", "value"] },
    },
  },
  required: ["segments"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const segments = requireList(value.segments, "segments", { ...LIMITS.segments, noun: "ordered positive parts" }).map((segment, index) => {
    const field = `segments[${index}]`;
    requireObject(segment, field);
    requireKnownFields(segment, field, segmentProperties);
    if (!Number.isFinite(segment.value) || segment.value <= 0) throw new TypeError(`${field}.value must be a finite number above zero`);
    return { label: requiredText(segment.label, `${field}.label`, { max: LIMITS.label }), value: segment.value };
  });
  requireDistinctText(segments.map((segment) => segment.label), "segments labels");
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  const totalLabel = optionalText(value.totalLabel, "totalLabel", { max: LIMITS.totalLabel });
  if (!Number.isFinite(sumAmounts(segments.map((segment) => segment.value)))) throw new TypeError("segments total must be finite; give every part in a common larger unit or magnitude");
  if (suffix === "%") {
    requirePercentageTotal(segments.map((segment) => segment.value), "percentage segments");
    if (totalLabel !== undefined) throw new TypeError("percentage segments must omit totalLabel");
    if (prefix !== undefined) throw new TypeError("percentage segments must omit a currency prefix");
  }
  return {
    ...presentationText(value),
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
    ...(totalLabel !== undefined && { totalLabel }),
    segments,
  };
}

export function render({ title, subtext, ...chart }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutExplodedStack(chart, measureText, options, localize);
  return { body: React.createElement(ExplodedStackBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
