import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { RippleBody, layoutRipple } from "./framework-ripple-effect-order-rings.jsx";

export const id = "framework-ripple-effect-order-rings";

const LIMITS = Object.freeze({ center: 26, rings: [1, 3], ringLabel: 22, nodes: [2, 10], perRing: 4, label: 26 });

const ringProperties = { label: { type: "string", minLength: 1, maxLength: LIMITS.ringLabel } };
const nodeProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  ring: { type: "integer", minimum: 1, maximum: LIMITS.rings[1] },
};

export const systemInstruction = `Show how the consequences of one cause spread as a ripple effect: a drop lands at the centre and each order of effect is one ripple further out, with every effect marked on the ripple it belongs to. Suits first-, second- and third-order effects of a decision, the impact of an outage over hours, days and weeks, a policy change by who feels it first, or a launch's reach.
Give center, the cause, in 1–${LIMITS.center} characters. Give ${LIMITS.rings[0]} to ${LIMITS.rings[1]} rings from the innermost outward, each with a label of 1–${LIMITS.ringLabel} characters naming that order of effect in the request's terms (such as First-order effects, Within a week or Felt by customers). Give ${LIMITS.nodes[0]} to ${LIMITS.nodes[1]} nodes, the effects, each with a distinct label of 1–${LIMITS.label} characters and ring, the number of the ripple it belongs to, counting the innermost as 1; every ring holds 1 to ${LIMITS.perRing} effects. Keep each supplied effect on the order the request gives it, and never invent amounts, dates or probabilities. ${presentationInstruction("that names the cause and what it sets off")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: { type: "string", minLength: 1, maxLength: LIMITS.center },
    rings: { type: "array", minItems: LIMITS.rings[0], maxItems: LIMITS.rings[1], items: { type: "object", additionalProperties: false, properties: ringProperties, required: ["label"] } },
    nodes: { type: "array", minItems: LIMITS.nodes[0], maxItems: LIMITS.nodes[1], items: { type: "object", additionalProperties: false, properties: nodeProperties, required: ["label", "ring"] } },
  },
  required: ["center", "rings", "nodes"],
};

export const options = {
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const rings = requireList(value.rings, "rings", { min: LIMITS.rings[0], max: LIMITS.rings[1], noun: "ripples" }).map((ring, index) => {
    requireKnownFields(ring, `rings[${index}]`, ringProperties);
    return { label: requiredText(ring.label, `rings[${index}].label`, { max: LIMITS.ringLabel }) };
  });
  requireDistinctText(rings.map((ring) => ring.label), "ripple labels");
  const nodes = requireList(value.nodes, "nodes", { min: LIMITS.nodes[0], max: LIMITS.nodes[1], noun: "effects" }).map((node, index) => {
    const field = `nodes[${index}]`;
    requireKnownFields(node, field, nodeProperties);
    return { label: requiredText(node.label, `${field}.label`, { max: LIMITS.label }), ring: requiredNumber(node.ring, `${field}.ring`, { min: 1, max: rings.length, integer: true }) };
  });
  requireDistinctText(nodes.map((node) => node.label), "effect labels");
  rings.forEach((ring, index) => {
    const held = nodes.filter((node) => node.ring === index + 1).length;
    if (held < 1 || held > LIMITS.perRing) throw new TypeError(`Ripple ${ring.label} holds ${held} effects; each ripple carries 1 to ${LIMITS.perRing}`);
  });
  return { ...presentationText(value), center: requiredText(value.center, "center", { max: LIMITS.center }), rings, nodes };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutRipple(parameters, measureText, options);
  return {
    body: React.createElement(RippleBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
