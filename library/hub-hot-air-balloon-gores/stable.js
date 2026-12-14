import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { HotAirBalloonBody, layoutHotAirBalloon } from "./hub-hot-air-balloon-gores.jsx";

export const id = "hub-hot-air-balloon-gores";

const LIMITS = Object.freeze({ satellites: { min: 3, max: 6 }, title: 24, description: 90, goal: 36 });

export const systemInstruction = `Show ${LIMITS.satellites.min} to ${LIMITS.satellites.max} drivers as the gores of a hot air balloon: each gore holds one driver's icon, with a leader to its title and description beside the balloon, half on each side, and an optional goal on the basket that the drivers lift. Use for growth levers, success factors, team strengths, funding sources, campaign pillars, or the forces behind one outcome.
Give the drivers in the order supplied, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what the driver does or contributes, and one icon id: a Tabler icon that fits (such as tabler:rocket, tabler:users, tabler:chart-bar, tabler:target, tabler:plug-connected, tabler:heart-rate-monitor) or the thesvg-color logo of a named product, taking its -light variant when it has one. Add a goal of 1 to ${LIMITS.goal} characters only when the request names the outcome the drivers serve. Never invent numbers.
${presentationInstruction("that names what the drivers lift")}`;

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
    goal: { type: "string", minLength: 1, maxLength: LIMITS.goal },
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
  const satellites = requireList(value.satellites, "satellites", { ...LIMITS.satellites, noun: "drivers" }).map(validSatellite);
  requireDistinctText(satellites.map((satellite) => satellite.title), "driver titles");
  const goal = optionalText(value.goal, "goal", { max: LIMITS.goal });
  return { ...presentationText(value), ...(goal === undefined ? {} : { goal }), satellites };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutHotAirBalloon(parameters, measureText, options);
  return { body: React.createElement(HotAirBalloonBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
