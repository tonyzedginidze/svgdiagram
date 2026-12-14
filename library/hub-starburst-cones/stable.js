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
import { StarburstConesBody, layoutStarburstCones } from "./hub-starburst-cones.jsx";

export const id = "hub-starburst-cones";

const LIMITS = Object.freeze({ satellites: { min: 4, max: 8 }, title: 26, description: 88 });

export const systemInstruction = `Show ${LIMITS.satellites.min} to ${LIMITS.satellites.max} peer components, pillars, or stages around one central subject as a starburst of tapered 3D cones radiating evenly from a single vanishing apex clockwise from 12 o'clock, each capped with its two-digit number and icon badge and paired with a flanking callout column on the left or right. Use for product launch readiness pillars, platform capabilities, operating model dimensions, or customer touchpoints.
Give the satellites in supplied order, drawn clockwise from 12 o'clock and numbered 01 through 0${LIMITS.satellites.max}. Each satellite has a distinct title of 1 to ${LIMITS.title} characters, a concise description of 1 to ${LIMITS.description} characters saying specifically what it covers, and one icon id: a Tabler icon that fits (such as tabler:search, tabler:bulb, tabler:settings, tabler:database, tabler:shield-check, tabler:target, tabler:clock, tabler:chart-line) or the thesvg-color logo of a named product, company, or technology, taking its -light variant when it has one. Equal cone lengths are schematic and imply no quantitative value or size; never invent numbers, percentages, amounts, or dates.
${presentationInstruction("that names the central subject and its components")}`;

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
    satellites: {
      type: "array",
      minItems: LIMITS.satellites.min,
      maxItems: LIMITS.satellites.max,
      items: {
        type: "object",
        additionalProperties: false,
        properties: satelliteProperties,
        required: Object.keys(satelliteProperties),
      },
    },
  },
  required: ["satellites"],
};

export const options = Object.fromEntries(
  ["typography", "spacing", "palette", "iconPaint", "iconShell"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]),
);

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

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const satellites = requireList(value.satellites, "satellites", { ...LIMITS.satellites, noun: "satellites" }).map(validSatellite);
  requireDistinctText(satellites.map((satellite) => satellite.title), "satellite titles");
  return { ...presentationText(value), satellites };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutStarburstCones(parameters, measureText, options);
  return {
    body: React.createElement(StarburstConesBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
