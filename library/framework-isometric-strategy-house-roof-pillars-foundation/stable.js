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
  requiredText,
} from "svgdiagram-ai/kit";
import {
  layoutStrategyHouse,
  StrategyHouseBody,
} from "./framework-isometric-strategy-house-roof-pillars-foundation.jsx";

export const id = "framework-isometric-strategy-house-roof-pillars-foundation";
const LIMITS = Object.freeze({ min: 2, max: 4, roof: 40, foundation: 56, title: 24, description: 48 });
const bandSchema = maxLength => ({
  type: "object",
  additionalProperties: false,
  properties: { title: { type: "string", minLength: 1, maxLength } },
  required: ["title"],
});
const pillarProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    roof: bandSchema(LIMITS.roof),
    pillars: {
      type: "array",
      minItems: LIMITS.min,
      maxItems: LIMITS.max,
      items: {
        type: "object",
        additionalProperties: false,
        properties: pillarProperties,
        required: ["title", "description"],
      },
    },
    foundation: bandSchema(LIMITS.foundation),
  },
  required: ["roof", "pillars", "foundation"],
};

export const systemInstruction = `Show a familiar strategy house with one shared aim as its roof, two to four parallel supports as pillars and one common enabling principle as its foundation. It suits business priorities, a school's ethos or a public-service charter.
Give roof.title (1–40 characters), then two to four pillars in supplied order. Each pillar has a distinct title (1–24 characters) and a specific, informative description (1–48 characters) explaining what that support covers. Give foundation.title (1–56 characters) naming the shared principle or enabler. Preserve supplied meanings and order; descriptions may use the request's facts and your own knowledge. The architecture expresses conceptual support, not measured strength, sequence, causation or a guaranteed result. Never invent quantities, percentages, dates or people.
${presentationInstruction("that names the strategy or shared aim")}`;

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish, accent: { type: "color", label: "Accent", optional: true } };

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const band = (field, max) => {
    requireObject(value[field], field);
    requireKnownFields(value[field], field, responseSchema.properties[field].properties);
    return { title: requiredText(value[field].title, `${field}.title`, { max }) };
  };
  requireList(value.pillars, "pillars", { min: LIMITS.min, max: LIMITS.max, noun: "pillars" });
  const pillars = value.pillars.map((pillar, index) => {
    const field = `pillars[${index}]`;
    requireObject(pillar, field);
    requireKnownFields(pillar, field, pillarProperties);
    return {
      title: requiredText(pillar.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(pillar.description, `${field}.description`, { max: LIMITS.description }),
    };
  });
  requireDistinctText(pillars.map(pillar => pillar.title), "Pillar titles");
  return {
    ...presentationText(value),
    roof: band("roof", LIMITS.roof),
    pillars,
    foundation: band("foundation", LIMITS.foundation),
  };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutStrategyHouse(parameters, measureText, options);
  return {
    body: React.createElement(StrategyHouseBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title: parameters.title, subtext: parameters.subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
