import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { KeyholeLevelsBody, layoutKeyholeLevels } from "./layers-keyhole-concentric-levels.jsx";

export const id = "layers-keyhole-concentric-levels";

const LIMITS = Object.freeze({
  rings: { min: 3, max: 5 },
  label: 24,
  description: 60,
});

const hubProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

const ringProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const systemInstruction = `Show one core wrapped by ${LIMITS.rings.min} to ${LIMITS.rings.max} nested levels as a projected stack of concentric ring slabs stepping down from a raised hub, with a wedge cut from the front edge to the hub exposing every level's cross-section; each level is labelled from its own section, and the hub carries the core's icon. Use for defence-in-depth security layers around protected data, a brand onion from essence outward, product levels from core benefit to augmented service, stakeholder circles around a team, or the layers of an onion architecture.
Give the hub a label of 1 to ${LIMITS.label} characters naming the core, an optional description of up to ${LIMITS.description} characters when the request says more about it, and an icon: a Tabler icon that fits (such as tabler:database, tabler:heart, tabler:users or tabler:shield) or the thesvg-color logo of a named product, company or technology, taking its -light variant when it has one.
Give the rings in order from the one touching the core to the outermost, each with a label of 1 to ${LIMITS.label} characters and a description of 1 to ${LIMITS.description} characters saying specifically what that level holds or does. Ring widths are equal and show nesting order only; never invent numbers.
${presentationInstruction("that names the core and its layers")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: { type: "object", additionalProperties: false, properties: hubProperties, required: ["label", "icon"] },
    rings: {
      type: "array",
      minItems: LIMITS.rings.min,
      maxItems: LIMITS.rings.max,
      items: { type: "object", additionalProperties: false, properties: ringProperties, required: ["label", "description"] },
    },
  },
  required: ["hub", "rings"],
};

export const options = { typography: DESIGN_STYLE_OPTIONS.typography, palette: DESIGN_STYLE_OPTIONS.palette };

function validRing(ring, index) {
  const field = `rings[${index}]`;
  requireObject(ring, field);
  requireKnownFields(ring, field, ringProperties);
  return {
    label: requiredText(ring.label, `${field}.label`, { max: LIMITS.label }),
    description: requiredText(ring.description, `${field}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireObject(value.hub, "hub");
  requireKnownFields(value.hub, "hub", hubProperties);
  const hubDescription = optionalText(value.hub.description, "hub.description", { max: LIMITS.description });
  const hub = {
    label: requiredText(value.hub.label, "hub.label", { max: LIMITS.label }),
    ...(hubDescription !== undefined && { description: hubDescription }),
    icon: requiredIcon(value.hub.icon, "hub.icon"),
  };
  const rings = requireList(value.rings, "rings", { ...LIMITS.rings, noun: "rings" }).map(validRing);
  requireDistinctText([hub.label, ...rings.map((ring) => ring.label)], "hub and ring labels");
  return { ...presentationText(value), hub, rings };
}

export function render(parameters, { measureText, options: chosen }) {
  const layout = layoutKeyholeLevels(parameters, measureText, chosen);
  return {
    body: React.createElement(KeyholeLevelsBody, { layout, hubIcon: parameters.hub.icon }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
