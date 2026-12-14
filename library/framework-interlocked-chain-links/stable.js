import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredExactText,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { ChainLinksBody, layoutChainLinks } from "./framework-interlocked-chain-links.jsx";

export const id = "framework-interlocked-chain-links";

const LIMITS = Object.freeze({ components: 3, title: 28, description: 90, label: 16 });

export const systemInstruction = `Show exactly ${LIMITS.components} tightly dependent components as three square chain links threaded through one another: the outer two lie flat and the middle one stands upright through both, each with a leader to its label. Use for parts that only work together, where one failure breaks the whole: the stages of an order fulfilment chain, the controls of a security posture, the handoffs of a release process, the partners of a joint offering.
Give the components left to right, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what that component holds up, and one icon id: a Tabler icon that fits (such as tabler:building-factory-2, tabler:truck-delivery, tabler:shield-check, tabler:users, tabler:settings, tabler:database) or the thesvg-color logo of a named product, taking its -light variant when it has one. Link sizes are equal and schematic; they never mean a value or rank.
Give highlight only when the request names the weakest or limiting component: its exact title and a label of 1 to ${LIMITS.label} characters in the request's words, such as Weakest link or Bottleneck. Never pick a weakest component yourself, and never invent numbers.
${presentationInstruction("that names the whole the components hold up together")}`;

const componentProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};
const highlightProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    components: {
      type: "array", minItems: LIMITS.components, maxItems: LIMITS.components,
      items: { type: "object", additionalProperties: false, properties: componentProperties, required: ["title", "description", "icon"] },
    },
    highlight: { type: "object", additionalProperties: false, properties: highlightProperties, required: ["title", "label"] },
  },
  required: ["components"],
};

// Each link takes its own palette color: a crossing reads only when its two bars differ in hue.
export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validComponent(component, index) {
  const path = `components[${index}]`;
  requireObject(component, path);
  requireKnownFields(component, path, componentProperties);
  return {
    title: requiredText(component.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(component.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(component.icon, `${path}.icon`),
  };
}

function validHighlight(highlight, titles) {
  requireObject(highlight, "highlight");
  requireKnownFields(highlight, "highlight", highlightProperties);
  const title = requiredExactText(highlight.title, "highlight.title", { max: LIMITS.title });
  if (!titles.includes(title)) throw new TypeError(`highlight.title must be the exact title of one component: ${titles.join(", ")}`);
  return { title, label: requiredText(highlight.label, "highlight.label", { max: LIMITS.label }) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const components = requireList(value.components, "components", { min: LIMITS.components, max: LIMITS.components, noun: "components" }).map(validComponent);
  const titles = components.map((component) => component.title);
  requireDistinctText(titles, "component titles");
  return {
    ...presentationText(value),
    components,
    ...(value.highlight !== undefined && { highlight: validHighlight(value.highlight, titles) }),
  };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutChainLinks(parameters, measureText, options);
  return { body: React.createElement(ChainLinksBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
