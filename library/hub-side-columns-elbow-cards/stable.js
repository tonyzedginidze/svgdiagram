import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction,
  presentationText, requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { SideColumnsBody, layoutSideColumns } from "./hub-side-columns-elbow-cards.jsx";

export const id = "hub-side-columns-elbow-cards";
const LIMITS = Object.freeze({ hubTitle: 32, hubDescription: 80, minSatellites: 2, maxSatellites: 8, title: 32, description: 90 });

export const systemInstruction = `Show one central product, service, team or idea with two to eight directly related capabilities, parts or stakeholders in left and right columns. The connections express association, without direction or order. This suits platform capabilities, product ecosystems and teams around a shared service.
Give hub.title up to 32 characters, an optional hub.description up to 80 characters, and hub.icon. Give two to eight satellites, each with title up to 32 characters, optional description up to 90 characters and icon. The first half, rounded up, appears on the left and the rest on the right, top to bottom. Descriptions may be omitted independently. Use specific, informative wording grounded in the request's facts and your own knowledge. Never invent numbers, amounts, percentages or dates. ${presentationInstruction("that names the central subject and its related parts")}
Icons: use a fitting Tabler icon, such as tabler:users, tabler:shield-check, tabler:database, tabler:api, tabler:chart-bar or tabler:bell. For a named product, company or technology, use its thesvg-color logo and the -light variant when available, such as thesvg-color:postgresql, thesvg-color:github-light or thesvg-color:stripe.`;

const itemSchema = (title, description) => ({
  type: "object",
  properties: {
    title: { type: "string", minLength: 1, maxLength: title },
    description: { type: "string", minLength: 1, maxLength: description },
    icon: { type: "string", minLength: 1, maxLength: 64 },
  },
  required: ["title", "icon"],
});

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: itemSchema(LIMITS.hubTitle, LIMITS.hubDescription),
    satellites: { type: "array", minItems: LIMITS.minSatellites, maxItems: LIMITS.maxSatellites, items: itemSchema(LIMITS.title, LIMITS.description) },
  },
  required: ["hub", "satellites"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validCard(value, field, titleMax, descriptionMax) {
  requireObject(value, field);
  const description = optionalText(value.description, `${field}.description`, { max: descriptionMax });
  return {
    title: requiredText(value.title, `${field}.title`, { max: titleMax }),
    ...(description !== undefined && { description }),
    icon: requiredIcon(value.icon, `${field}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.satellites, "satellites", { min: LIMITS.minSatellites, max: LIMITS.maxSatellites, noun: "satellites" });
  return {
    ...presentationText(value),
    hub: validCard(value.hub, "hub", LIMITS.hubTitle, LIMITS.hubDescription),
    satellites: value.satellites.map((card, index) => validCard(card, `satellites[${index}]`, LIMITS.title, LIMITS.description)),
  };
}

export function render({ title, subtext, hub, satellites }, { measureText, options }) {
  const layout = layoutSideColumns(hub, satellites, measureText, options);
  return { body: React.createElement(SideColumnsBody, { hub, satellites, layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
