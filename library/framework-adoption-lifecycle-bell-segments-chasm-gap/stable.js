import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireAllOrNone, requireDistinctText, requireKnownFields, requireList, requireObject, requiredText } from "svgdiagram-ai/kit";
import { ADOPTER_SEGMENTS, AdoptionCurveBody, layoutAdoptionCurve } from "./framework-adoption-lifecycle-bell-segments-chasm-gap.jsx";

export const id = "framework-adoption-lifecycle-bell-segments-chasm-gap";

export const systemInstruction = `Show Rogers' diffusion of innovations adoption curve with Moore's chasm, for how a product, technology, practice, policy or service spreads through a market, an organization or a community. The bell is a true normal curve split at its standard deviations into Rogers' five fixed adopter segments in this order, with his fixed population shares drawn by the diagram: innovators 2.5%, early adopters 13.5%, early majority 34%, late majority 34%, laggards 16%. Never change, reorder or add segments.
Give segments only when the request supplies something for them: exactly five entries in that fixed order, each with an optional name of 1–24 characters only when the segment names must be translated or reworded (every segment or none), and an optional description of 1–60 characters saying what that group needs, values or does in the request's subject (every segment or none). Use specific, informative descriptions from the request and your own knowledge.
Give chasm, a note of 1–32 characters on the gap between early adopters and the early majority (what it takes to cross it), only when the request concerns crossing it; without it the curve has no gap.
Give highlight only when the request says where the subject stands now: segment is the index 0–4 of that segment, and label of 1–24 characters names the subject or its position. Never invent percentages, counts or dates. ${presentationInstruction("that names the subject being adopted")}`;

const SEGMENT_PROPERTIES = {
  name: { type: "string", minLength: 1, maxLength: 24 },
  description: { type: "string", minLength: 1, maxLength: 60 },
};
const HIGHLIGHT_PROPERTIES = {
  segment: { type: "integer", minimum: 0, maximum: ADOPTER_SEGMENTS.length - 1 },
  label: { type: "string", minLength: 1, maxLength: 24 },
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    segments: { type: "array", minItems: 5, maxItems: 5, items: { type: "object", properties: SEGMENT_PROPERTIES, additionalProperties: false } },
    chasm: { type: "string", minLength: 1, maxLength: 32 },
    highlight: { type: "object", properties: HIGHLIGHT_PROPERTIES, required: ["segment", "label"], additionalProperties: false },
  },
  required: [],
};

export const options = {
  ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => !name.startsWith("icon"))),
  accent: { type: "color", label: "Accent", optional: true },
};

function validSegments(segments) {
  if (segments === undefined) return undefined;
  requireList(segments, "segments", { min: 5, max: 5, noun: "adopter segments" });
  const valid = segments.map((segment, index) => {
    const field = `segments[${index}]`;
    requireKnownFields(segment, field, SEGMENT_PROPERTIES);
    const name = optionalText(segment.name, `${field}.name`, { max: 24 });
    const description = optionalText(segment.description, `${field}.description`, { max: 60 });
    return { ...(name !== undefined && { name }), ...(description !== undefined && { description }) };
  });
  requireAllOrNone(valid, "name", "Give a name for every segment or for none");
  requireAllOrNone(valid, "description", "Give a description for every segment or for none");
  if (valid[0].name === undefined && valid[0].description === undefined) throw new TypeError("segments must carry names or descriptions; leave segments out otherwise");
  if (valid[0].name !== undefined) requireDistinctText(valid.map((segment) => segment.name), "segments[].name");
  return valid;
}

function validHighlight(highlight) {
  if (highlight === undefined) return undefined;
  requireKnownFields(highlight, "highlight", HIGHLIGHT_PROPERTIES);
  if (!Number.isInteger(highlight.segment) || highlight.segment < 0 || highlight.segment >= ADOPTER_SEGMENTS.length) throw new TypeError(`highlight.segment must be an integer from 0 to ${ADOPTER_SEGMENTS.length - 1}`);
  return { segment: highlight.segment, label: requiredText(highlight.label, "highlight.label", { max: 24 }) };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const segments = validSegments(value.segments);
  const chasm = optionalText(value.chasm, "chasm", { max: 32 });
  const highlight = validHighlight(value.highlight);
  return { ...presentationText(value), ...(segments && { segments }), ...(chasm !== undefined && { chasm }), ...(highlight && { highlight }) };
}

export function render({ title, subtext, ...parameters }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutAdoptionCurve(parameters, measureText, options, localize);
  return { body: React.createElement(AdoptionCurveBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
