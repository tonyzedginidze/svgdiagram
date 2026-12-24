import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { CubePyramidsBody, layoutCubePyramids } from "./framework-cube-core-face-pyramids.jsx";

export const id = "framework-cube-core-face-pyramids";

const LIMITS = Object.freeze({ components: { min: 3, max: 5 }, title: 28, description: 90 });

export const systemInstruction = `Show one core as an isometric cube with ${LIMITS.components.min} to ${LIMITS.components.max} components extending it, each a square pyramid rising from one face of the cube with a leader to its label beside the cube. Use for a platform and the products built on it, a shared service and the teams it equips, a brand and its sub-brands, or a mission and its programmes.
Give the hub, the core the components extend: a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying what it provides to every component, and one icon id. Give the components in reading order, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what that component does with the core, and one icon id. Icons: a Tabler icon that fits (such as tabler:database, tabler:bulb, tabler:settings, tabler:chart-line, tabler:target, tabler:users, tabler:shield-check) or the thesvg-color logo of a named product, taking its -light variant when it has one. Pyramids are equal and never mean a value, rank or order; never invent numbers.
${presentationInstruction("that names the core and what extends it")}`;

const partProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};
const partSchema = { type: "object", additionalProperties: false, properties: partProperties, required: ["title", "description", "icon"] };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: partSchema,
    components: { type: "array", minItems: LIMITS.components.min, maxItems: LIMITS.components.max, items: partSchema },
  },
  required: ["hub", "components"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validPart(part, path) {
  requireObject(part, path);
  requireKnownFields(part, path, partProperties);
  return {
    title: requiredText(part.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(part.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(part.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const hub = validPart(value.hub, "hub");
  const components = requireList(value.components, "components", { ...LIMITS.components, noun: "components" }).map((component, index) => validPart(component, `components[${index}]`));
  requireDistinctText([hub.title, ...components.map((component) => component.title)], "hub and component titles");
  return { ...presentationText(value), hub, components };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCubePyramids(parameters, measureText, options, localize);
  return { body: React.createElement(CubePyramidsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
