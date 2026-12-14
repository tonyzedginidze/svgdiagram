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
import { SpiralHexagonHubBody, layoutSpiralHexagonHub } from "./hub-spiral-hexagon-arms.jsx";

export const id = "hub-spiral-hexagon-arms";

const LIMITS = Object.freeze({
  satellites: 6,
  hubLabel: 18,
  title: 24,
  description: 84,
});

export const systemInstruction = `Show a central dark hexagonal hub surrounded by ${LIMITS.satellites} pinwheeling spiral arms of progressively shrinking rounded hexagons, with an icon in each primary hexagon and ${LIMITS.satellites} split left and right detail cards. It suits six peer channels, modalities, capabilities, or ecosystem spokes radiating from one core hub. hub holds the central core with label (short 1–2 word caption inside the dark hexagon, up to ${LIMITS.hubLabel} characters). satellites holds exactly ${LIMITS.satellites} peer arms arranged clockwise starting at the top (top-left arm, top-right arm, mid-right arm, bottom-right arm, bottom-left arm, mid-left arm). Each satellite has title (card heading, up to ${LIMITS.title} characters), description (concise explanation on the card, up to ${LIMITS.description} characters), and icon (a Tabler icon drawn on the primary hexagon, such as tabler:truck, tabler:bus, tabler:plane, tabler:ship, tabler:train, or tabler:walk). ${presentationInstruction("that names the central hub or ecosystem")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const hubSchema = {
  type: "object",
  properties: {
    label: textSchema(LIMITS.hubLabel),
  },
  required: ["label"],
  additionalProperties: false,
};

const satelliteSchema = {
  type: "object",
  properties: {
    title: textSchema(LIMITS.title),
    description: textSchema(LIMITS.description),
    icon: textSchema(48),
  },
  required: ["title", "description", "icon"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: hubSchema,
    satellites: { type: "array", items: satelliteSchema, minItems: LIMITS.satellites, maxItems: LIMITS.satellites },
  },
  required: ["hub", "satellites"],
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
  };
  requireList(v.satellites, "satellites", { min: LIMITS.satellites, max: LIMITS.satellites, noun: "spiral arms" });
  const satellites = v.satellites.map((satellite, index) => {
    const field = `satellites[${index}]`;
    requireObject(satellite, field);
    requireKnownFields(satellite, field, satelliteSchema.properties);
    return {
      title: requiredText(satellite.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(satellite.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(satellite.icon, `${field}.icon`),
    };
  });
  requireDistinctText(satellites.map((satellite) => satellite.title), "satellites.title");
  return {
    ...presentationText(v),
    hub,
    satellites,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions }) {
  const layout = layoutSpiralHexagonHub(parameters, measureText, renderOptions);
  return {
    body: React.createElement(SpiralHexagonHubBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
