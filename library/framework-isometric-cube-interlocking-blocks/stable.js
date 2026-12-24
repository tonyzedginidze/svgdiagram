import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { CubeBlocksBody, layoutCubeBlocks } from "./framework-isometric-cube-interlocking-blocks.jsx";

export const id = "framework-isometric-cube-interlocking-blocks";

const LIMITS = Object.freeze({ components: { min: 3, max: 8 }, title: 28, description: 90 });

export const systemInstruction = `Show ${LIMITS.components.min} to ${LIMITS.components.max} components as solid blocks that interlock into one isometric cube, each block numbered on a visible face, with a leader to its label beside the cube. Use for the components of a solution, the building blocks of a strategy, the parts of a complete offering, or the pillars of an operating model.
Give the components in reading order, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what that component contributes to the whole, and one icon id: a Tabler icon that fits (such as tabler:database, tabler:bulb, tabler:settings, tabler:chart-line, tabler:target, tabler:users, tabler:shield-check) or the thesvg-color logo of a named product, taking its -light variant when it has one. Block sizes and positions are fixed by the assembly and never mean a value or rank; never invent numbers.
${presentationInstruction("that names the whole the components make up")}`;

const componentProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    components: {
      type: "array", minItems: LIMITS.components.min, maxItems: LIMITS.components.max,
      items: { type: "object", additionalProperties: false, properties: componentProperties, required: ["title", "description", "icon"] },
    },
  },
  required: ["components"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validComponent(component, index) {
  const path = `components[${index}]`;
  requireKnownFields(component, path, componentProperties);
  return {
    title: requiredText(component.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(component.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(component.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const components = requireList(value.components, "components", { ...LIMITS.components, noun: "components" }).map(validComponent);
  requireDistinctText(components.map((component) => component.title), "component titles");
  return { ...presentationText(value), components };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCubeBlocks(parameters, measureText, options, localize);
  return { body: React.createElement(CubeBlocksBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
