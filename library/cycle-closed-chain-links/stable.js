import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { ChainCycleBody, layoutChainCycle } from "./cycle-closed-chain-links.jsx";

export const id = "cycle-closed-chain-links";

const LIMITS = Object.freeze({ stages: { min: 4, max: 7 }, title: 28, description: 84 });
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const stageFields = { title: text(LIMITS.title), description: text(LIMITS.description) };

export const systemInstruction = `Show a closed cycle of ${LIMITS.stages.min} to ${LIMITS.stages.max} stages drawn as interlocked chain links in a ring: each stage depends on the next and the last depends on the first, so the loop holds only while every link holds. Use for a continuous improvement loop, a supply chain that feeds back into itself, a customer retention cycle, a learning cycle or a revenue flywheel. Give stages in loop order, read clockwise from the top and numbered from 1, starting from the step the request names first or the natural starting point; each has a distinct title of 1 to ${LIMITS.title} characters and an optional description of 1 to ${LIMITS.description} characters saying specifically what happens at that stage and what it hands to the next. Each link touches only its two neighbours; the chain shows dependence around the loop, never measured strength, duration or share. Never invent numbers, dates or durations. ${presentationInstruction("that names the cycle")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: { type: "array", minItems: LIMITS.stages.min, maxItems: LIMITS.stages.max, items: { type: "object", additionalProperties: false, properties: stageFields, required: ["title"] } },
  },
  required: ["stages"],
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map((stage, index) => {
    const field = `stages[${index}]`;
    requireKnownFields(stage, field, stageFields);
    const description = optionalText(stage.description, `${field}.description`, { max: LIMITS.description });
    return { title: requiredText(stage.title, `${field}.title`, { max: LIMITS.title }), ...(description !== undefined && { description }) };
  });
  requireDistinctText(stages.map((stage) => stage.title), "Stage titles");
  return { ...presentationText(value), stages };
}

export const options = {
  ...Object.fromEntries(["typography", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

export function render(parameters, { measureText, options }) {
  const layout = layoutChainCycle(parameters, measureText, options);
  return { body: React.createElement(ChainCycleBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
