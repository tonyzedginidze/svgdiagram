import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredExactText,
  requiredNumber, requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { GumballMachineBody, layoutGumballMachine } from "./stats-gumball-machine-category-mix.jsx";

export const id = "stats-gumball-machine-category-mix";

const LIMITS = Object.freeze({ segments: [2, 6], total: [20, 90], label: 24, unit: 20, newestLabel: 48 });

export const systemInstruction = `Show what one counted pool is made of as a gumball machine: the glass globe holds exactly one ball per counted unit, each ball colored by its category, and a key beside it gives each category's count and share. Use it for support tickets by category, portfolio positions by asset class, candidates by source, survey answers or orders by channel.
Give unit, the plural noun for what is counted, 1 to ${LIMITS.unit} characters, such as tickets, positions or orders.
Give ${LIMITS.segments[0]} to ${LIMITS.segments[1]} segments, the categories in the supplied order, each with a distinct label of 1 to ${LIMITS.label} characters and value, its supplied whole count of 1 or more; the counts together total ${LIMITS.total[0]} to ${LIMITS.total[1]}, one ball each. Totals and shares are derived from the values.
Optionally give newest, the single most recent unit, drawn waiting in the machine's chute and counted in its category: group, the exact label of the segment it belongs to, and label, 1 to ${LIMITS.newestLabel} characters saying specifically what that unit is. Give newest only when the request names that item.
Use only supplied numbers; never invent, estimate, round or rescale them.
${presentationInstruction("that names the pool and what its mix is counted by")}`;

const segmentProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "integer", minimum: 1, description: "This category's supplied whole count; one ball per unit." },
};
const newestProperties = {
  group: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "Exact label of the segment the newest unit belongs to." },
  label: { type: "string", minLength: 1, maxLength: LIMITS.newestLabel, description: "What the newest unit is." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Plural noun for what is counted, such as tickets." },
    segments: {
      type: "array", minItems: LIMITS.segments[0], maxItems: LIMITS.segments[1], description: `Categories in the supplied order; their counts total ${LIMITS.total[0]} to ${LIMITS.total[1]}.`,
      items: { type: "object", additionalProperties: false, properties: segmentProperties, required: ["label", "value"] },
    },
    newest: {
      type: "object", additionalProperties: false, description: "The single most recent unit, waiting in the chute and counted in its segment.",
      properties: newestProperties, required: ["group", "label"],
    },
  },
  required: ["unit", "segments"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validSegment(segment, index) {
  const path = `segments[${index}]`;
  requireObject(segment, path);
  requireKnownFields(segment, path, segmentProperties);
  return { label: requiredText(segment.label, `${path}.label`, { max: LIMITS.label }), value: requiredNumber(segment.value, `${path}.value`, { min: 1, integer: true }) };
}

function validNewest(newest, segments) {
  requireObject(newest, "newest");
  requireKnownFields(newest, "newest", newestProperties);
  const group = requiredExactText(newest.group, "newest.group", { max: LIMITS.label });
  if (!segments.some((segment) => segment.label === group)) {
    throw new TypeError(`newest.group "${group}" is not a segment label; use one of: ${segments.map((segment) => segment.label).join(", ")}`);
  }
  return { group, label: requiredText(newest.label, "newest.label", { max: LIMITS.newestLabel }) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const unit = requiredText(value.unit, "unit", { max: LIMITS.unit });
  const segments = requireList(value.segments, "segments", { min: LIMITS.segments[0], max: LIMITS.segments[1], noun: "segments" }).map(validSegment);
  requireDistinctText(segments.map((segment) => segment.label), "segments labels");
  const total = sumAmounts(segments.map((segment) => segment.value));
  if (total < LIMITS.total[0] || total > LIMITS.total[1]) {
    throw new TypeError(`segments total ${total} units; the machine holds one ball per unit, so the counts must total ${LIMITS.total[0]} to ${LIMITS.total[1]}`);
  }
  const newest = value.newest === undefined ? undefined : validNewest(value.newest, segments);
  return { ...presentationText(value), unit, segments, ...(newest && { newest }) };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutGumballMachine(parameters, measureText, options, localize);
  return { body: React.createElement(GumballMachineBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
