import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { HoneycombHubBody, layoutHoneycombHub } from "./hub-honeycomb-ring.jsx";

export const id = "hub-honeycomb-ring";

const LIMITS = Object.freeze({
  hubLabel: 20,
  title: 24,
  description: 90,
  satellites: 6,
});

const iconSchema = { type: "string", minLength: 1, maxLength: 64 };
const hubProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.hubLabel },
  icon: iconSchema,
};
const satelliteProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: iconSchema,
};

export const systemInstruction =
  "Show one central hub surrounded by six peer pillars, capabilities, components or workstreams arranged in a closed " +
  "honeycomb ring, with three numbered callouts on the left (01–03 top to bottom) and three on the right (04–06 top to bottom). " +
  `Give hub with a concise label (1–${LIMITS.hubLabel} characters) and a supported icon. ` +
  `Give exactly ${LIMITS.satellites} satellites, each with a distinct title (1–${LIMITS.title} characters), ` +
  `a specific, informative description (1–${LIMITS.description} characters), and a supported icon. ` +
  "Keep the six satellites as peers around the central hub; callout numbers index the cells and do not imply rank, sequence or dependency. " +
  "Never invent metrics, dates or unrequested claims. " +
  "Icons: use a fitting Tabler icon such as tabler:database, tabler:shield-check, tabler:bolt, tabler:users-group, tabler:send or tabler:chart-bar, " +
  "or a supported thesvg-color logo (-light variant when available) for a named product, company or technology. " +
  presentationInstruction("that names the hub and its six surrounding pillars");

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: {
      type: "object",
      additionalProperties: false,
      properties: hubProperties,
      required: ["label", "icon"],
    },
    satellites: {
      type: "array",
      minItems: LIMITS.satellites,
      maxItems: LIMITS.satellites,
      items: {
        type: "object",
        additionalProperties: false,
        properties: satelliteProperties,
        required: ["title", "description", "icon"],
      },
    },
  },
  required: ["hub", "satellites"],
};

export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Accent", optional: true },
};

function validSatellite(satellite, index) {
  const field = `satellites[${index}]`;
  requireKnownFields(satellite, field, satelliteProperties);
  return {
    title: requiredText(satellite.title, `${field}.title`, { max: LIMITS.title }),
    description: requiredText(satellite.description, `${field}.description`, { max: LIMITS.description }),
    icon: requiredIcon(satellite.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireKnownFields(value.hub, "hub", hubProperties);
  const hub = {
    label: requiredText(value.hub.label, "hub.label", { max: LIMITS.hubLabel }),
    icon: requiredIcon(value.hub.icon, "hub.icon"),
  };
  const satellites = requireList(value.satellites, "satellites", {
    min: LIMITS.satellites,
    max: LIMITS.satellites,
    noun: "satellites",
  }).map(validSatellite);
  requireDistinctText(
    [hub.label, ...satellites.map((satellite) => satellite.title)],
    "Hub label and satellite titles",
  );
  return { ...presentationText(value), hub, satellites };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutHoneycombHub(parameters, measureText);
  return {
    body: React.createElement(HoneycombHubBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
