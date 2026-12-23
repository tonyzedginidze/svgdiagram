import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText,
  requireAllOrNone, requireKnownFields, requireList, requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { ConicalFunnelBody, layoutConicalFunnel } from "./funnel-isometric-conical-frustum-tiers-stage-callouts.jsx";

export const id = "funnel-isometric-conical-frustum-tiers-stage-callouts";
const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const stageProperties = { title: text(22), description: text(64), value: text(16) };
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: { type: "array", minItems: 3, maxItems: 4, items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title"] } },
  },
  required: ["stages"],
};

export const systemInstruction = `Show an ordered narrowing funnel as one continuous solid cone with three or four touching tiers, first stage at the top. Suitable for sales stages, hiring stages and idea screening. Give stages in supplied order, each with title up to 22 characters and an independently optional specific description up to 64 characters. Give a supplied value display string up to 16 characters for every stage or for none; preserve its exact number and unit formatting. The visible schematic-shape note means neither radius nor area encodes the values, population, retention, effort or duration. Do not infer conversion rates or change the stage order. Use specific informative descriptions from the request and your knowledge, but never invent numbers, amounts, dates or claims of observed results. ${presentationInstruction("that names the narrowing stages")}`;
export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish, accent: { type: "color", label: "Funnel", optional: true } };

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { min: 3, max: 4, noun: "stages" }).map((entry, index) => {
    const field = `stages[${index}]`;
    requireKnownFields(entry, field, stageProperties);
    const description = optionalText(entry.description, `${field}.description`, { max: 64 });
    const amount = optionalText(entry.value, `${field}.value`, { max: 16 });
    return {
      title: requiredText(entry.title, `${field}.title`, { max: 22 }),
      ...(description !== undefined && { description }),
      ...(amount !== undefined && { value: amount }),
    };
  });
  requireAllOrNone(stages, "value", "Give supplied values for every stage or for none");
  return { ...presentationText(value), stages };
}

export function render(parameters, { measureText, options, label }) {
  const layout = layoutConicalFunnel(parameters, measureText, options, label);
  return { body: React.createElement(ConicalFunnelBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
