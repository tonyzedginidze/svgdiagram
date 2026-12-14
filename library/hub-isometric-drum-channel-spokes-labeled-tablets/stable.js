import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireAllOrNone,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { DrumHubBody, layoutDrumHub } from "./hub-isometric-drum-channel-spokes-labeled-tablets.jsx";

export const id = "hub-isometric-drum-channel-spokes-labeled-tablets";

const LIMITS = Object.freeze({
  hub: { title: 24, description: 64 },
  satellites: { min: 4, max: 8 },
  satellite: { title: 18, description: 34 },
});

export const systemInstruction =
  "Show one hub as a central drum and four to eight satellites in two columns either side of it, each joined to the hub by its own channel: the services on a shared platform, the teams around a customer function, the channels fed by one campaign, or the partners around a core offer. " +
  `Give the hub a title up to ${LIMITS.hub.title} characters, a description up to ${LIMITS.hub.description} characters saying what it provides, and optionally one icon. ` +
  `Give four to eight satellites in supplied order, each with a title up to ${LIMITS.satellite.title} characters, a description up to ${LIMITS.satellite.description} characters stating its specific role toward the hub as one short phrase, and an icon for every satellite or for none. ` +
  "Every satellite connects only to the hub; position and channel length show direct association, never sequence, rank or quantity. Do not invent numbers. " +
  "Icons: use a Tabler icon that fits (such as tabler:users, tabler:database, tabler:chart-bar), or the thesvg-color logo, its -light variant when it has one, for a named product, company or technology. " +
  presentationInstruction("that names the hub and its satellites");

const iconSchema = { type: "string", minLength: 1, maxLength: 64 };
const hubProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.hub.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.hub.description },
  icon: iconSchema,
};
const satelliteProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.satellite.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.satellite.description },
  icon: iconSchema,
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: { type: "object", additionalProperties: false, properties: hubProperties, required: ["title", "description"] },
    satellites: {
      type: "array",
      minItems: LIMITS.satellites.min,
      maxItems: LIMITS.satellites.max,
      items: { type: "object", additionalProperties: false, properties: satelliteProperties, required: ["title", "description"] },
    },
  },
  required: ["hub", "satellites"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validIcon(icon, field) {
  return icon === undefined ? {} : { icon: requiredIcon(icon, field) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireObject(value.hub, "hub");
  requireKnownFields(value.hub, "hub", hubProperties);
  const satellites = requireList(value.satellites, "satellites", { ...LIMITS.satellites, noun: "satellites" }).map((satellite, index) => {
    const field = `satellites[${index}]`;
    requireObject(satellite, field);
    requireKnownFields(satellite, field, satelliteProperties);
    return {
      title: requiredText(satellite.title, `${field}.title`, { max: LIMITS.satellite.title }),
      description: requiredText(satellite.description, `${field}.description`, { max: LIMITS.satellite.description }),
      ...validIcon(satellite.icon, `${field}.icon`),
    };
  });
  requireAllOrNone(satellites, "icon", "Give every satellite an icon, or none of them");
  requireDistinctText(satellites.map((satellite) => satellite.title), "satellite titles");
  return {
    ...presentationText(value),
    hub: {
      title: requiredText(value.hub.title, "hub.title", { max: LIMITS.hub.title }),
      description: requiredText(value.hub.description, "hub.description", { max: LIMITS.hub.description }),
      ...validIcon(value.hub.icon, "hub.icon"),
    },
    satellites,
  };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutDrumHub(parameters, measureText, options);
  return {
    body: React.createElement(DrumHubBody, { layout, hub: parameters.hub, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
