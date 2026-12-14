import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { LightbulbHubBody, layoutLightbulbHub } from "./hub-lightbulb-ideas.jsx";

export const id = "hub-lightbulb-ideas";

const LIMITS = Object.freeze({ satellites: { min: 4, max: 6 }, title: 26, description: 90 });

export const systemInstruction = `Show ${LIMITS.satellites.min} to ${LIMITS.satellites.max} ideas branching from a lightbulb: each idea is an icon disc joined to the bulb by a curved line, with its title and description beside it, half on each side. Use for brainstorm outcomes, innovation themes, product ideas, creative principles, or the drivers of one insight.
Give the ideas in the order supplied, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what the idea is or achieves, and one icon id: a Tabler icon that fits (such as tabler:target, tabler:users, tabler:chart-bar, tabler:settings, tabler:bulb, tabler:rocket) or the thesvg-color logo of a named product, taking its -light variant when it has one. Never invent numbers.
${presentationInstruction("that names what the ideas are for")}`;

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
    satellites: { type: "array", minItems: LIMITS.satellites.min, maxItems: LIMITS.satellites.max, items: { type: "object", additionalProperties: false, properties: satelliteProperties, required: ["title", "description", "icon"] } },
  },
  required: ["satellites"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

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
  requireKnownFields(value, "parameters", responseSchema.properties);
  const satellites = requireList(value.satellites, "satellites", { ...LIMITS.satellites, noun: "ideas" }).map(validSatellite);
  requireDistinctText(satellites.map((satellite) => satellite.title), "idea titles");
  return { ...presentationText(value), satellites };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutLightbulbHub(parameters, measureText, options);
  return { body: React.createElement(LightbulbHubBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
