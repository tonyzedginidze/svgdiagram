import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { CutawayCubeBody, layoutCutawayCube } from "./framework-cube-cutaway-core.jsx";

export const id = "framework-cube-cutaway-core";

const LIMITS = Object.freeze({ components: 3, title: 28, description: 90 });

export const systemInstruction = `Show one whole as an isometric cube with its near corner cut away, revealing a core cube inside whose ${LIMITS.components} visible faces are the ${LIMITS.components} components that make the whole work, each face numbered with a leader to its label beside the cube. Use for a product and the capabilities behind it, a service and what powers it, a brand and its core values, or a strategy and its three foundations.
Give the subject, the whole that holds the components: a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying what the whole offers, and one icon id. Give exactly ${LIMITS.components} components in reading order, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what that component contributes inside the whole, and one icon id. Icons: a Tabler icon that fits (such as tabler:database, tabler:bulb, tabler:settings, tabler:chart-line, tabler:target, tabler:users, tabler:shield-check) or the thesvg-color logo of a named product, taking its -light variant when it has one. The cut and the core's size are schematic and never mean a share, value or rank; never invent numbers.
${presentationInstruction("that names the whole and what lies inside it")}`;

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
    subject: partSchema,
    components: { type: "array", minItems: LIMITS.components, maxItems: LIMITS.components, items: partSchema },
  },
  required: ["subject", "components"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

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
  const subject = validPart(value.subject, "subject");
  const components = requireList(value.components, "components", { min: LIMITS.components, max: LIMITS.components, noun: "components" })
    .map((component, index) => validPart(component, `components[${index}]`));
  requireDistinctText([subject.title, ...components.map((component) => component.title)], "subject and component titles");
  return { ...presentationText(value), subject, components };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCutawayCube(parameters, measureText, options, localize);
  return { body: React.createElement(CutawayCubeBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
