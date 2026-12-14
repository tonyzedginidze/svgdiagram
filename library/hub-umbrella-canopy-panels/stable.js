import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { UmbrellaBody, layoutUmbrella } from "./hub-umbrella-canopy-panels.jsx";

export const id = "hub-umbrella-canopy-panels";

const LIMITS = Object.freeze({ satellites: { min: 3, max: 8 }, title: 24, description: 80, hub: 32 });

export const systemInstruction = `Show ${LIMITS.satellites.min} to ${LIMITS.satellites.max} peer parts as the panels of one open umbrella: each canopy panel holds one part's icon, with a leader down to its title and description beneath the canopy, and an optional sheltered subject on the shaft that the umbrella covers. Use for brands under an umbrella brand, coverages in one insurance policy, services under one contract, programs under one initiative, or protections over one group.
Give the parts in the order supplied, left to right across the canopy, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what the part covers or provides, and one icon id: a Tabler icon that fits (such as tabler:shield-check, tabler:headset, tabler:cloud, tabler:users, tabler:heart, tabler:car) or the thesvg-color logo of a named product, taking its -light variant when it has one. Add a hub only when the request names who or what the umbrella covers: a title of 1 to ${LIMITS.hub} characters and one icon id. Never invent numbers.
${presentationInstruction("that names the umbrella")}`;

const satelliteProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};
const hubProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.hub },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: { type: "object", additionalProperties: false, properties: hubProperties, required: ["title", "icon"] },
    satellites: { type: "array", minItems: LIMITS.satellites.min, maxItems: LIMITS.satellites.max, items: { type: "object", additionalProperties: false, properties: satelliteProperties, required: ["title", "description", "icon"] } },
  },
  required: ["satellites"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validSatellite(satellite, index) {
  const path = `satellites[${index}]`;
  requireObject(satellite, path);
  requireKnownFields(satellite, path, satelliteProperties);
  return {
    title: requiredText(satellite.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(satellite.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(satellite.icon, `${path}.icon`),
  };
}

function validHub(hub) {
  requireObject(hub, "hub");
  requireKnownFields(hub, "hub", hubProperties);
  return { title: requiredText(hub.title, "hub.title", { max: LIMITS.hub }), icon: requiredIcon(hub.icon, "hub.icon") };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const satellites = requireList(value.satellites, "satellites", { ...LIMITS.satellites, noun: "parts" }).map(validSatellite);
  requireDistinctText(satellites.map((satellite) => satellite.title), "part titles");
  return { ...presentationText(value), ...(value.hub === undefined ? {} : { hub: validHub(value.hub) }), satellites };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutUmbrella(parameters, measureText, options);
  return { body: React.createElement(UmbrellaBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
