import React from "react";
import {
  STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { KeystoneArchBody, layoutKeystoneArch } from "./framework-keystone-arch-stones.jsx";

export const id = "framework-keystone-arch-stones";

const LIMITS = Object.freeze({ components: [2, 3], componentTitle: 22, hubTitle: 14, foundationTitle: 18, description: 44, roofTitle: 48 });
const SIDES = Object.freeze(["left", "right"]);

export const systemInstruction = `Show what one outcome rests on as a masonry arch: two foundation piers, wedge-shaped stones rising from each pier, one keystone at the crown that locks every stone in place, and a deck on top naming what the arch supports. It suits launch prerequisites, a value proposition and its supports, a team's roles around one critical owner, or a strategy and its enablers. Give roof, the supported outcome, a title of 1–${LIMITS.roofTitle} characters. Give hub, the keystone: the single element without which the rest fails, a title of 1–${LIMITS.hubTitle} characters. Give left and right, the two sides of the arch. Each has a foundation with a title of 1–${LIMITS.foundationTitle} characters and a specific description of 1–${LIMITS.description} characters, and ${LIMITS.components[0]} or ${LIMITS.components[1]} components in order from the foundation upward, each resting on the one before it, with a title of 1–${LIMITS.componentTitle} characters; one or two short words sit best on a stone. Both sides have the same number of components, and every title is distinct. ${presentationInstruction("that names what the arch supports")}`;

const titled = (max) => ({ type: "object", properties: { title: { type: "string", minLength: 1, maxLength: max } }, required: ["title"], additionalProperties: false });

const sideSchema = {
  type: "object",
  properties: {
    foundation: {
      type: "object",
      properties: {
        title: { type: "string", minLength: 1, maxLength: LIMITS.foundationTitle },
        description: { type: "string", minLength: 1, maxLength: LIMITS.description },
      },
      required: ["title", "description"],
      additionalProperties: false,
    },
    components: { type: "array", minItems: LIMITS.components[0], maxItems: LIMITS.components[1], items: titled(LIMITS.componentTitle) },
  },
  required: ["foundation", "components"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    roof: titled(LIMITS.roofTitle),
    hub: titled(LIMITS.hubTitle),
    left: sideSchema,
    right: sideSchema,
  },
  required: ["roof", "hub", "left", "right"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
};

function validTitled(value, field, max) {
  requireKnownFields(value, field, { title: true });
  return { title: requiredText(value.title, `${field}.title`, { max }) };
}

function validSide(value, field) {
  requireKnownFields(value, field, sideSchema.properties);
  requireKnownFields(value.foundation, `${field}.foundation`, sideSchema.properties.foundation.properties);
  requireList(value.components, `${field}.components`, { min: LIMITS.components[0], max: LIMITS.components[1], noun: "components" });
  return {
    foundation: {
      title: requiredText(value.foundation.title, `${field}.foundation.title`, { max: LIMITS.foundationTitle }),
      description: requiredText(value.foundation.description, `${field}.foundation.description`, { max: LIMITS.description }),
    },
    components: value.components.map((component, index) => validTitled(component, `${field}.components[${index}]`, LIMITS.componentTitle)),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  const roof = validTitled(value.roof, "roof", LIMITS.roofTitle);
  const hub = validTitled(value.hub, "hub", LIMITS.hubTitle);
  const [left, right] = SIDES.map((side) => validSide(value[side], side));
  if (left.components.length !== right.components.length) {
    throw new TypeError(`left.components and right.components must have the same number of components, so the keystone sits at the crown; received ${left.components.length} and ${right.components.length}`);
  }
  requireDistinctText([hub, left.foundation, right.foundation, ...left.components, ...right.components].map((part) => part.title), "Foundation, component and keystone titles");
  return { ...presentationText(value), roof, hub, left, right };
}

export function render({ title, subtext, ...parameters }, { measureText, options }) {
  const layout = layoutKeystoneArch(parameters, measureText);
  return {
    body: React.createElement(KeystoneArchBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
