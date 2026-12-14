import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText,
  requireDistinctText, requireKnownFields, requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { WingedCompassBody, layoutWingedCompass } from "./hub-winged-compass-facets.jsx";

export const id = "hub-winged-compass-facets";

const LIMITS = Object.freeze({
  hubTitle: 28,
  hubDescription: 48,
  satellites: { min: 4, max: 12 },
  title: 28,
  description: 56,
});

const hubProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.hubTitle },
  description: { type: "string", minLength: 1, maxLength: LIMITS.hubDescription },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

const satelliteProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction = `Show one central subject surrounded by ${LIMITS.satellites.min} to ${LIMITS.satellites.max} directly related pillars, capabilities, or domains arranged as symmetrical bilateral winged arms around a central circular compass hub. Arms pair across rows from top to bottom (01 left, 02 right, 03 left, 04 right, and so on) with folded ribbon facets holding each item's icon and number. Use for strategic operating models, platform capability ecosystems, governance frameworks, or multi-pillar plans around a single north star.
Give hub with title (1 to ${LIMITS.hubTitle} characters), optional description (1 to ${LIMITS.hubDescription} characters), and icon. Give ${LIMITS.satellites.min} to ${LIMITS.satellites.max} satellites, each with title (1 to ${LIMITS.title} characters), optional description (1 to ${LIMITS.description} characters), and icon. Satellite titles differ from each other. Descriptions may be omitted independently. Arm sizes and folds are schematic and show association around the center, never quantities or proportions; never invent numbers, amounts, percentages, or dates.
${presentationInstruction("that names the central subject and its surrounding pillars")}
Icons: use a fitting Tabler icon, such as tabler:compass, tabler:flag, tabler:database, tabler:shield-check, tabler:server, tabler:lock, tabler:plug, or tabler:users. For a named product, company, or technology, use its thesvg-color logo and the -light variant when available, such as thesvg-color:postgresql, thesvg-color:github-light, or thesvg-color:stripe.`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: {
      type: "object",
      additionalProperties: false,
      properties: hubProperties,
      required: ["title", "icon"],
    },
    satellites: {
      type: "array",
      minItems: LIMITS.satellites.min,
      maxItems: LIMITS.satellites.max,
      description: "Pillars or capabilities around the central hub, paired left and right from top to bottom (01 left, 02 right, etc.).",
      items: {
        type: "object",
        additionalProperties: false,
        properties: satelliteProperties,
        required: ["title", "icon"],
      },
    },
  },
  required: ["hub", "satellites"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Compass accent", optional: true },
};

function validHub(hub) {
  requireObject(hub, "hub");
  requireKnownFields(hub, "hub", hubProperties);
  const description = optionalText(hub.description, "hub.description", { max: LIMITS.hubDescription });
  return {
    title: requiredText(hub.title, "hub.title", { max: LIMITS.hubTitle }),
    ...(description !== undefined && { description }),
    icon: requiredIcon(hub.icon, "hub.icon"),
  };
}

function validSatellite(satellite, index) {
  const path = `satellites[${index}]`;
  requireObject(satellite, path);
  requireKnownFields(satellite, path, satelliteProperties);
  const description = optionalText(satellite.description, `${path}.description`, { max: LIMITS.description });
  return {
    title: requiredText(satellite.title, `${path}.title`, { max: LIMITS.title }),
    ...(description !== undefined && { description }),
    icon: requiredIcon(satellite.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const hub = validHub(value.hub);
  const satellites = requireList(value.satellites, "satellites", { ...LIMITS.satellites, noun: "satellites" }).map(validSatellite);
  requireDistinctText(satellites.map((item) => item.title), "satellite titles");
  return { ...presentationText(value), hub, satellites };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutWingedCompass(parameters, measureText, options);
  return {
    body: React.createElement(WingedCompassBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
