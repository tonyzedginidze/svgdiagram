import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { GearTrainBody, layoutGearTrain } from "./framework-meshing-gear-train.jsx";

export const id = "framework-meshing-gear-train";

const LIMITS = Object.freeze({ satellites: { min: 3, max: 6 }, hub: 28, title: 28, description: 90 });

export const systemInstruction = `Show one central outcome as a large hub gear with ${LIMITS.satellites.min} to ${LIMITS.satellites.max} driver gears meshing directly with it. Every driver engages the hub, and no driver touches another. Use for the levers of a business outcome, the capabilities behind a launch, the programs moving a goal, or the functions sustaining an operating model.
Give the hub a title of 1 to ${LIMITS.hub} characters naming the outcome, and one icon id. Give the drivers as satellites in the order supplied; the first half (rounded up) reads down the left side and the rest down the right side, with no rank or sequence implied. Each satellite has a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically how it moves the outcome, and one icon id. Gear sizes are schematic, so never supply weights or scores. Never invent numbers.
Icons: a Tabler icon that fits (such as tabler:target, tabler:users, tabler:rocket, tabler:settings, tabler:chart-line, tabler:heart-handshake), or the thesvg-color logo of a named product, company, or technology, taking its -light variant when it has one.
${presentationInstruction("that names the outcome the drivers turn")}`;

const hubProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.hub },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

const satelliteProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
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
  required: ["hub", "satellites"],
};

export const options = {
  ...Object.fromEntries(["typography", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validSatellite(satellite, index) {
  const path = `satellites[${index}]`;
  requireKnownFields(satellite, path, satelliteProperties);
  return {
    title: requiredText(satellite.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(satellite.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(satellite.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireObject(value.hub, "hub");
  requireKnownFields(value.hub, "hub", hubProperties);
  const hub = { title: requiredText(value.hub.title, "hub.title", { max: LIMITS.hub }), icon: requiredIcon(value.hub.icon, "hub.icon") };
  const satellites = requireList(value.satellites, "satellites", { ...LIMITS.satellites, noun: "driver gears" }).map(validSatellite);
  requireDistinctText(satellites.map((satellite) => satellite.title), "driver titles");
  return { ...presentationText(value), hub, satellites };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutGearTrain(parameters, measureText, options);
  return { body: React.createElement(GearTrainBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
