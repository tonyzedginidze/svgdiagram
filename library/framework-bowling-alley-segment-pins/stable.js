import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireChoice, requireDistinctText, requireKnownFields, requireList,
  requiredExactText, requiredText,
} from "svgdiagram-ai/kit";
import { BowlingAlleyBody, PIN_KINDS, layoutBowlingAlley } from "./framework-bowling-alley-segment-pins.jsx";

export const id = "framework-bowling-alley-segment-pins";

const LIMITS = Object.freeze({ segments: { min: 3, max: 10 }, name: 28, kindName: 16, edges: { min: 0, max: 12 } });

export const systemInstruction = `Show ${LIMITS.segments.min} to ${LIMITS.segments.max} segments as bowling pins in a triangle at the end of a lane, a ball rolling at the head pin: the first segment is the head pin, the beachhead, and the rest fill the rows behind it in order. Each pin's posture shows its state: won pins lie knocked down, targeted pins lean, later pins stand. Use for Moore's bowling alley and any plan that wins one foothold and uses it to take the next: market segments from a beachhead, land-and-expand across departments, a regional rollout, a product extended to adjacent uses.
Give segments in order from the beachhead outward, each with a name of 1 to ${LIMITS.name} characters and a kind: won (already taken), targeted (being pursued now) or later (planned after). Give kinds: exactly three records, one per kind (won, targeted, later), each with the state's name in 1 to ${LIMITS.kindName} characters in the request's language, such as Won, Targeted now and Later. Give ${LIMITS.edges.min} to ${LIMITS.edges.max} edges, each a knock-on link where winning one segment helps win another, with from and to copying the exact segment names and from listed before to; give only links the request supports. Pin positions show order only; never invent numbers, sizes or dates.
${presentationInstruction("that names the expansion plan")}`;

const segmentProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  kind: { type: "string", enum: PIN_KINDS },
};
const kindProperties = {
  kind: { type: "string", enum: PIN_KINDS },
  name: { type: "string", minLength: 1, maxLength: LIMITS.kindName },
};
const edgeProperties = {
  from: { type: "string", minLength: 1, maxLength: LIMITS.name },
  to: { type: "string", minLength: 1, maxLength: LIMITS.name },
};
const list = (properties, limits) => ({
  type: "array", minItems: limits.min, maxItems: limits.max,
  items: { type: "object", additionalProperties: false, properties, required: Object.keys(properties) },
});

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    segments: list(segmentProperties, LIMITS.segments),
    kinds: list(kindProperties, { min: PIN_KINDS.length, max: PIN_KINDS.length }),
    edges: list(edgeProperties, LIMITS.edges),
  },
  required: ["segments", "kinds", "edges"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validSegment(segment, index) {
  const path = `segments[${index}]`;
  requireKnownFields(segment, path, segmentProperties);
  return { name: requiredExactText(segment.name, `${path}.name`, { max: LIMITS.name }), kind: requireChoice(segment.kind, `${path}.kind`, PIN_KINDS) };
}

function validKind(record, index) {
  const path = `kinds[${index}]`;
  requireKnownFields(record, path, kindProperties);
  return { kind: requireChoice(record.kind, `${path}.kind`, PIN_KINDS), name: requiredText(record.name, `${path}.name`, { max: LIMITS.kindName }) };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const segments = requireList(value.segments, "segments", { ...LIMITS.segments, noun: "segments" }).map(validSegment);
  requireDistinctText(segments.map((segment) => segment.name), "segment names");
  const kinds = requireList(value.kinds, "kinds", { min: PIN_KINDS.length, max: PIN_KINDS.length, noun: "kinds, one per state" }).map(validKind);
  const missing = PIN_KINDS.filter((kind) => !kinds.some((record) => record.kind === kind));
  if (missing.length) throw new TypeError(`kinds must name every state once; missing ${missing.join(", ")}`);
  requireDistinctText(kinds.map((record) => record.name), "kinds[].name");
  const order = new Map(segments.map((segment, index) => [segment.name, index]));
  const seen = new Set();
  const edges = requireList(value.edges, "edges", { ...LIMITS.edges, noun: "edges" }).map((edge, index) => {
    const path = `edges[${index}]`;
    requireKnownFields(edge, path, edgeProperties);
    const from = requiredExactText(edge.from, `${path}.from`, { max: LIMITS.name }), to = requiredExactText(edge.to, `${path}.to`, { max: LIMITS.name });
    for (const [field, name] of [["from", from], ["to", to]]) {
      if (!order.has(name)) throw new TypeError(`${path}.${field} must copy the exact name of a segment`);
    }
    if (order.get(from) >= order.get(to)) throw new TypeError(`${path}.from must name a segment listed before ${path}.to`);
    const key = JSON.stringify([from, to]);
    if (seen.has(key)) throw new TypeError(`${path} repeats a link`);
    seen.add(key);
    return { from, to };
  });
  return { ...presentationText(value), segments, kinds, edges };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBowlingAlley(parameters, measureText, options, localize);
  return { body: React.createElement(BowlingAlleyBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
