import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredExactText,
  requiredText,
} from "svgdiagram-ai/kit";
import { ExplodedTempleBody, layoutExplodedTemple } from "./framework-temple-pillars-exploded-focus-column.jsx";

export const id = "framework-temple-pillars-exploded-focus-column";

const LIMITS = Object.freeze({ pillars: { min: 3, max: 6 }, components: { min: 2, max: 5 }, roof: 48, pillar: 24, title: 28, description: 72 });

export const systemInstruction = `Show one overarching goal held up by parallel pillars as a classical temple, with one pillar taken apart beside it: the goal on the entablature under a pediment, ${LIMITS.pillars.min} to ${LIMITS.pillars.max} equal fluted columns each named for one pillar, and the focus pillar's column drawn again large beside the temple as a stack of drums, one drum per component of that pillar. It suits strategy pillars with a deep dive into one, company values with one expanded into behaviours, or a capability framework with one capability split into its building blocks.
Give roof.title (1 to ${LIMITS.roof} characters) naming the goal the pillars hold up. Give ${LIMITS.pillars.min} to ${LIMITS.pillars.max} pillars in the order supplied, left to right, each with a distinct title of 1 to ${LIMITS.pillar} characters. Give focus: the exact title of the one pillar to break down. Give ${LIMITS.components.min} to ${LIMITS.components.max} components of that pillar, bottom drum first, each with a distinct title of 1 to ${LIMITS.title} characters and a description of 1 to ${LIMITS.description} characters saying specifically what that component is or does. Equal columns and equal drums express structure only, never strength, rank, share or a score; never invent numbers.
${presentationInstruction("that names the goal and the pillar being broken down")}`;

const pillarProperties = { title: { type: "string", minLength: 1, maxLength: LIMITS.pillar } };
const componentProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    roof: { type: "object", additionalProperties: false, properties: { title: { type: "string", minLength: 1, maxLength: LIMITS.roof } }, required: ["title"] },
    pillars: { type: "array", minItems: LIMITS.pillars.min, maxItems: LIMITS.pillars.max, items: { type: "object", additionalProperties: false, properties: pillarProperties, required: ["title"] } },
    focus: { type: "string", minLength: 1, maxLength: LIMITS.pillar },
    components: {
      type: "array", minItems: LIMITS.components.min, maxItems: LIMITS.components.max,
      items: { type: "object", additionalProperties: false, properties: componentProperties, required: ["title", "description"] },
    },
  },
  required: ["roof", "pillars", "focus", "components"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validPillar(pillar, index) {
  const path = `pillars[${index}]`;
  requireObject(pillar, path);
  requireKnownFields(pillar, path, pillarProperties);
  return { title: requiredExactText(pillar.title, `${path}.title`, { max: LIMITS.pillar }) };
}

function validComponent(component, index) {
  const path = `components[${index}]`;
  requireObject(component, path);
  requireKnownFields(component, path, componentProperties);
  return {
    title: requiredText(component.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(component.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireObject(value.roof, "roof");
  requireKnownFields(value.roof, "roof", responseSchema.properties.roof.properties);
  const pillars = requireList(value.pillars, "pillars", { ...LIMITS.pillars, noun: "pillars" }).map(validPillar);
  requireDistinctText(pillars.map((pillar) => pillar.title), "pillar titles");
  const focus = requiredExactText(value.focus, "focus", { max: LIMITS.pillar });
  if (!pillars.some((pillar) => pillar.title === focus)) throw new TypeError(`focus must be the exact title of one pillar; "${focus}" matches none of ${pillars.map((pillar) => `"${pillar.title}"`).join(", ")}`);
  const components = requireList(value.components, "components", { ...LIMITS.components, noun: "components" }).map(validComponent);
  requireDistinctText(components.map((component) => component.title), "component titles");
  return {
    ...presentationText(value),
    roof: { title: requiredText(value.roof.title, "roof.title", { max: LIMITS.roof }) },
    pillars,
    focus,
    components,
  };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutExplodedTemple(parameters, measureText, options);
  return { body: React.createElement(ExplodedTempleBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
