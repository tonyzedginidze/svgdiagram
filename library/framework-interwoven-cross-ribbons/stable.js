import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { InterwovenCrossBody, layoutInterwovenCross } from "./framework-interwoven-cross-ribbons.jsx";

export const id = "framework-interwoven-cross-ribbons";

const LIMITS = Object.freeze({ pillars: 4, title: 24, description: 88 });

export const systemInstruction = `Show exactly four interlocking pillars of one framework as four three-segment tonal L-shaped ribbons woven in 90-degree rotational symmetry around a hollow central cross, with each ribbon carrying its numeral on its outer rounded cap, its upright icon on its inner curved bend, and its aligned callout block in the adjacent outer quadrant. Use for four balanced, mutually reinforcing pillars or disciplines such as a growth operating model, a security posture, an operational excellence framework or a four-part capability model.
Give exactly ${LIMITS.pillars} pillars in clockwise order starting at the top right: top right (01), bottom right (02), bottom left (03), top left (04). Each pillar has a distinct title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters stating specifically what that pillar covers or delivers, and one icon id: a Tabler icon that fits (such as tabler:magnet, tabler:bolt, tabler:repeat, tabler:trending-up, tabler:shield-check, tabler:compass, tabler:cpu) or the thesvg-color logo of a named product, taking its -light variant when it has one. Equal ribbon bands show balanced structure and reading order only, never duration, effort or weight; never invent numbers or percentages.
${presentationInstruction("that names the framework")}`;

const pillarProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    pillars: {
      type: "array",
      minItems: LIMITS.pillars,
      maxItems: LIMITS.pillars,
      items: { type: "object", additionalProperties: false, properties: pillarProperties, required: ["title", "description", "icon"] },
    },
  },
  required: ["pillars"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validPillar(pillar, index) {
  const path = `pillars[${index}]`;
  requireObject(pillar, path);
  requireKnownFields(pillar, path, pillarProperties);
  return {
    title: requiredText(pillar.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(pillar.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(pillar.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const pillars = requireList(value.pillars, "pillars", { min: LIMITS.pillars, max: LIMITS.pillars, noun: "pillars" }).map(validPillar);
  requireDistinctText(pillars.map((pillar) => pillar.title), "pillar titles");
  return { ...presentationText(value), pillars };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutInterwovenCross(parameters, measureText, options);
  return { body: React.createElement(InterwovenCrossBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
