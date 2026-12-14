import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { RadialCardsBody, layoutRadialCards } from "./hub-center-disc-radial-icon-cards.jsx";

export const id = "hub-center-disc-radial-icon-cards";

const LIMITS = Object.freeze({ hub: 28, minSatellites: 3, maxSatellites: 8, title: 28, description: 90 });

export const systemInstruction = `Show a hub and spoke: one central idea, product, team, or goal with three to eight parts, capabilities, stakeholders, or services around it, each directly tied to the center, such as the modules of a platform, the pillars of a strategy, the teams that support a customer, the channels of a marketing mix, or the benefits of a product.
Give the hub: the center in one to four words, with one icon id. Give three to eight satellites, in supplied order, without implying sequence or rank. For each give a short title of one to four words, an optional one-sentence description, and one icon id. Make every description specific and informative: use the facts the request gives and your own knowledge to fill in what it leaves out. ${presentationInstruction("that names the diagram")} Never invent numbers or dates. Spacing shows direct association only, never sequence, duration or quantitative share.
Icons: use a Tabler icon that fits (such as tabler:users, tabler:shield-check, tabler:chart-bar, tabler:database, tabler:bolt, tabler:world). When the hub or a satellite is a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:salesforce, thesvg-color:github-light, thesvg-color:slack).`;

const itemProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: {
      type: "object",
      properties: { title: { type: "string", minLength: 1, maxLength: LIMITS.hub }, icon: { type: "string", minLength: 1, maxLength: 64 } },
      required: ["title", "icon"],
    },
    satellites: {
      type: "array",
      minItems: LIMITS.minSatellites,
      maxItems: LIMITS.maxSatellites,
      items: { type: "object", properties: itemProperties, required: ["title", "icon"] },
    },
  },
  required: ["hub", "satellites"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validSatellite(satellite, index) {
  const field = `satellites[${index}]`;
  requireObject(satellite, field);
  const description = optionalText(satellite.description, `${field}.description`, { max: LIMITS.description });
  return {
    title: requiredText(satellite.title, `${field}.title`, { max: LIMITS.title }),
    ...(description !== undefined && { description }),
    icon: requiredIcon(satellite.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireObject(value.hub, "hub");
  requireList(value.satellites, "satellites", { min: LIMITS.minSatellites, max: LIMITS.maxSatellites, noun: "satellites" });
  return {
    ...presentationText(value),
    hub: { title: requiredText(value.hub.title, "hub.title", { max: LIMITS.hub }), icon: requiredIcon(value.hub.icon, "hub.icon") },
    satellites: value.satellites.map(validSatellite),
  };
}

export function render({ title, subtext, hub, satellites }, { measureText, options }) {
  const layout = layoutRadialCards(hub, satellites, measureText, options);
  return {
    body: React.createElement(RadialCardsBody, { hub, satellites, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
