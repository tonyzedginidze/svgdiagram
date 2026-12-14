import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { InterwovenHaloBody, layoutInterwovenHalo } from "./hub-interwoven-halo-loops.jsx";

export const id = "hub-interwoven-halo-loops";

const LIMITS = Object.freeze({
  rings: 4,
  hubLabel: 20,
  ringLabel: 18,
  title: 28,
  description: 96,
});

export const systemInstruction = `Show a central hub surrounded by ${LIMITS.rings} interwoven elliptical halo loops arranged symmetrically around a central medallion, with curved labels on each loop and ${LIMITS.rings} aligned detail cards on the left and right. It suits operating models, platform capabilities, strategic pillars, organizational principles, and ecosystem models where four peer domains reinforce one core. hub holds the central theme with label (short 1–2 word caption inside the medallion, up to ${LIMITS.hubLabel} characters) and icon (a Tabler icon such as tabler:bulb, tabler:cpu, tabler:target-arrow, or tabler:world). rings holds exactly ${LIMITS.rings} peer loops in clockwise order starting top-left (top-left, top-right, bottom-right, bottom-left). Each ring has label (short 1–2 word curved band label, up to ${LIMITS.ringLabel} characters), title (card heading, up to ${LIMITS.title} characters), description (concise explanation on the card, up to ${LIMITS.description} characters), and icon (a Tabler icon such as tabler:compass, tabler:rocket, tabler:users-group, or tabler:shield-check). ${presentationInstruction("that names the central system or model")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const hubSchema = {
  type: "object",
  properties: {
    label: textSchema(LIMITS.hubLabel),
    icon: textSchema(48),
  },
  required: ["label", "icon"],
  additionalProperties: false,
};

const ringSchema = {
  type: "object",
  properties: {
    label: textSchema(LIMITS.ringLabel),
    title: textSchema(LIMITS.title),
    description: textSchema(LIMITS.description),
    icon: textSchema(48),
  },
  required: ["label", "title", "description", "icon"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: hubSchema,
    rings: { type: "array", items: ringSchema, minItems: LIMITS.rings, maxItems: LIMITS.rings },
  },
  required: ["hub", "rings"],
  additionalProperties: false,
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(v) {
  requireObject(v, "parameters");
  requireKnownFields(v, "parameters", responseSchema.properties);
  requireObject(v.hub, "hub");
  requireKnownFields(v.hub, "hub", hubSchema.properties);
  const hub = {
    label: requiredText(v.hub.label, "hub.label", { max: LIMITS.hubLabel }),
    icon: requiredIcon(v.hub.icon, "hub.icon"),
  };
  requireList(v.rings, "rings", { min: LIMITS.rings, max: LIMITS.rings, noun: "halo rings" });
  const rings = v.rings.map((ring, index) => {
    const field = `rings[${index}]`;
    requireObject(ring, field);
    requireKnownFields(ring, field, ringSchema.properties);
    return {
      label: requiredText(ring.label, `${field}.label`, { max: LIMITS.ringLabel }),
      title: requiredText(ring.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(ring.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(ring.icon, `${field}.icon`),
    };
  });
  requireDistinctText(rings.map((ring) => ring.title), "rings.title");
  return {
    ...presentationText(v),
    hub,
    rings,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutInterwovenHalo(parameters, measureText, renderOptions);
  return {
    body: React.createElement(InterwovenHaloBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
