import React from "react";
import {
  englishLabels,
  PLOT_STYLE_OPTIONS,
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
  sumAmounts,
} from "svgdiagram-ai/kit";
import { HemicycleBody, layoutHemicycle } from "./chart-hemicycle-seat-rows-group-blocks-target-line.jsx";

export const id = "chart-hemicycle-seat-rows-group-blocks-target-line";

const LIMITS = Object.freeze({ minGroups: 2, maxGroups: 8, minTotal: 10, maxTotal: 200, label: 28, totalLabel: 24, targetLabel: 20, unit: 12 });

export const systemInstruction = `Show one complete whole of countable units (votes, seats, people, responses, customers) as a hemicycle: one equal dot per unit in concentric semicircular rows, filled from left to right in the supplied group order so each group forms one block. Use it for a vote outcome, a board or committee composition, a workforce by role, survey responses by answer or customers by plan. Give ${LIMITS.minGroups}–${LIMITS.maxGroups} segments, each with a distinct label of 1–${LIMITS.label} characters and an integer count from zero; counts total ${LIMITS.minTotal}–${LIMITS.maxTotal}. Preserve the supplied order and exact counts, including zero groups; never invent, round or scale counts to fit. totalLabel (1–${LIMITS.totalLabel}) names the whole under the arc, such as "Votes cast". Optional unit (1–${LIMITS.unit}) names what one dot counts, in the plural. Give referenceLine only when the request states a number of units the first groups must reach, such as a majority or a two-thirds approval; referenceLine has value, that integer count, and label (1–${LIMITS.targetLabel}), which names it. ${presentationInstruction("that names the whole")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    totalLabel: { type: "string", minLength: 1, maxLength: LIMITS.totalLabel },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    referenceLine: { type: "object", additionalProperties: false, properties: { value: { type: "integer", minimum: 1, maximum: LIMITS.maxTotal }, label: { type: "string", minLength: 1, maxLength: LIMITS.targetLabel } }, required: ["value", "label"] },
    segments: {
      type: "array",
      minItems: LIMITS.minGroups,
      maxItems: LIMITS.maxGroups,
      items: {
        type: "object",
  additionalProperties: false,
        properties: {
          label: { type: "string", minLength: 1, maxLength: LIMITS.label },
          count: { type: "integer", minimum: 0, maximum: LIMITS.maxTotal },
        },
        required: ["label", "count"],
      },
    },
  },
  required: ["totalLabel", "segments"],
};

export const options = {
  ...PLOT_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(v) {
  requireObject(v, "parameters");
  requireKnownFields(v, "parameters", responseSchema.properties);
  requireList(v.segments, "segments", { min: LIMITS.minGroups, max: LIMITS.maxGroups, noun: "groups" });
  const segments = v.segments.map((segment, index) => {
    requireObject(segment, `segments[${index}]`);
    requireKnownFields(segment, `segments[${index}]`, responseSchema.properties.segments.items.properties);
    return {
      label: requiredText(segment.label, `segments[${index}].label`, { max: LIMITS.label }),
      count: requiredNumber(segment.count, `segments[${index}].count`, { min: 0, max: LIMITS.maxTotal, integer: true }),
    };
  });
  requireDistinctText(segments.map(({ label }) => label), "segments[].label");
  const total = sumAmounts(segments.map(({ count }) => count));
  if (total < LIMITS.minTotal || total > LIMITS.maxTotal) throw new TypeError(`segment counts must total ${LIMITS.minTotal}–${LIMITS.maxTotal}; got ${total}`);
  const totalLabel = requiredText(v.totalLabel, "totalLabel", { max: LIMITS.totalLabel });
  const unit = optionalUnit(v.unit, "unit", { max: LIMITS.unit });
  let referenceLine;
  if (v.referenceLine !== undefined) {
    requireKnownFields(v.referenceLine, "referenceLine", responseSchema.properties.referenceLine.properties);
    referenceLine = {
      value: requiredNumber(v.referenceLine.value, "referenceLine.value", { min: 1, max: total, integer: true }),
      label: requiredText(v.referenceLine.label, "referenceLine.label", { max: LIMITS.targetLabel }),
    };
  }
  return {
    ...presentationText(v),
    totalLabel,
    ...(unit !== undefined && { unit }),
    ...(referenceLine !== undefined && { referenceLine }),
    segments,
  };
}

export function render({ title, subtext, ...v }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutHemicycle(v, measureText, options, localize);
  return {
    body: React.createElement(HemicycleBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
