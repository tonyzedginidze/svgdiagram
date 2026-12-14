import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalText,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { PuzzleStarBody, layoutPuzzleStar } from "./hub-interlocking-puzzle-star.jsx";

export const id = "hub-interlocking-puzzle-star";

const LIMITS = Object.freeze({
  satellites: 5,
  hubLabel: 26,
  hubDescription: 44,
  label: 24,
  description: 84,
});

export const systemInstruction = `Show one central concept supported by exactly ${LIMITS.satellites} interlocking pillars as a 5-point jigsaw puzzle star: a central pentagon core locking via puzzle tabs into five colored star-point pieces, each carrying an icon and paired with a flanking callout. It suits core value frameworks, five-pillar strategies, trust models, and platform ecosystems.
hub is an object with label (1 to ${LIMITS.hubLabel} characters naming the central concept) and optional description (1 to ${LIMITS.hubDescription} characters).
satellites holds exactly ${LIMITS.satellites} distinct pillars arranged clockwise from the top point (01 top, 02 upper-right, 03 lower-right, 04 lower-left, 05 upper-left). Each satellite has label (short 1–3 word pillar name, up to ${LIMITS.label} characters), description (concise explanation, up to ${LIMITS.description} characters), and icon (a fitting Tabler icon such as tabler:lock, tabler:activity, tabler:shield-check, tabler:receipt, or tabler:headset). Never invent numbers, dates, or percentages. ${presentationInstruction("that names the central framework or model")}`;

const hubSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    label: { type: "string", minLength: 1, maxLength: LIMITS.hubLabel },
    description: { type: "string", minLength: 1, maxLength: LIMITS.hubDescription },
  },
  required: ["label"],
};

const satelliteSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    label: { type: "string", minLength: 1, maxLength: LIMITS.label },
    description: { type: "string", minLength: 1, maxLength: LIMITS.description },
    icon: { type: "string", minLength: 1, maxLength: 64 },
  },
  required: ["label", "description", "icon"],
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: hubSchema,
    satellites: {
      type: "array",
      minItems: LIMITS.satellites,
      maxItems: LIMITS.satellites,
      items: satelliteSchema,
    },
  },
  required: ["hub", "satellites"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireObject(value.hub, "hub");
  requireKnownFields(value.hub, "hub", hubSchema.properties);
  const hubDescription = optionalText(value.hub.description, "hub.description", { max: LIMITS.hubDescription });
  const hub = {
    label: requiredText(value.hub.label, "hub.label", { max: LIMITS.hubLabel }),
    ...(hubDescription !== undefined ? { description: hubDescription } : {}),
  };

  const rawSatellites = requireList(value.satellites, "satellites", {
    min: LIMITS.satellites,
    max: LIMITS.satellites,
    noun: "star pillars",
  });
  const satellites = rawSatellites.map((s, index) => {
    const field = `satellites[${index}]`;
    requireObject(s, field);
    requireKnownFields(s, field, satelliteSchema.properties);
    return {
      label: requiredText(s.label, `${field}.label`, { max: LIMITS.label }),
      description: requiredText(s.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(s.icon, `${field}.icon`),
    };
  });
  requireDistinctText(satellites.map((s) => s.label), "satellites.label");

  return {
    ...presentationText(value),
    hub,
    satellites,
  };
}

export function render({ title, subtext, hub, satellites }, { measureText, options: renderOptions }) {
  const layout = layoutPuzzleStar({ hub, satellites }, measureText, renderOptions);
  return {
    body: React.createElement(PuzzleStarBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
