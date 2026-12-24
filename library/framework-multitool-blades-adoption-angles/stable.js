import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { MultitoolBody, layoutMultitool } from "./framework-multitool-blades-adoption-angles.jsx";

export const id = "framework-multitool-blades-adoption-angles";

const LIMITS = Object.freeze({ tools: { min: 3, max: 8 }, label: 22 });

export const systemInstruction = `Show one offering made of ${LIMITS.tools.min} to ${LIMITS.tools.max} capabilities as a pocket multitool: each capability is a tool hinged in the body, opened to an angle set by its adoption percentage, folded flush at 0% and fully open at 100%. Use for platform features by share of accounts using them, service lines by share of clients buying them, or a team's skills by share of members practising them.
Give the tools in the order to show them, each with a label of 1 to ${LIMITS.label} characters naming the capability and an adoptionPercent from 0 to 100, where 1 represents 1% (62 is drawn 62% of the way to fully open). Leave adoptionPercent out only for a tool that is planned and not available yet; 0 means available but unused. Take every percentage from the request and never invent one.
${presentationInstruction("that names the offering and what the percentages measure")}`;

const toolProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  adoptionPercent: { type: "number", minimum: 0, maximum: 100 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    tools: { type: "array", minItems: LIMITS.tools.min, maxItems: LIMITS.tools.max, items: { type: "object", additionalProperties: false, properties: toolProperties, required: ["label"] } },
  },
  required: ["tools"],
};

export const options = {
  accent: { type: "color", label: "Body color", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validTool(tool, index) {
  const path = `tools[${index}]`;
  requireKnownFields(tool, path, toolProperties);
  const label = requiredText(tool.label, `${path}.label`, { max: LIMITS.label });
  if (tool.adoptionPercent === undefined) return { label };
  return { label, adoptionPercent: requiredNumber(tool.adoptionPercent, `${path}.adoptionPercent`, { min: 0, max: 100 }) };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const tools = requireList(value.tools, "tools", { ...LIMITS.tools, noun: "tools" }).map(validTool);
  requireDistinctText(tools.map((tool) => tool.label), "tool labels");
  return { ...presentationText(value), tools };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutMultitool(parameters, measureText, options, localize);
  return { body: React.createElement(MultitoolBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
