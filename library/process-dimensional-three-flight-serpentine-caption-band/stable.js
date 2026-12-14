import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalText,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requiredText,
} from "svgdiagram-ai/kit";
import {
  SerpentineProcessBody,
  layoutSerpentineProcess,
} from "./process-dimensional-three-flight-serpentine-caption-band.jsx";

export const id = "process-dimensional-three-flight-serpentine-caption-band";
const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: 24 },
  description: { type: "string", minLength: 1, maxLength: 56 },
};
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array",
      minItems: 3,
      maxItems: 3,
      items: {
        type: "object",
        additionalProperties: false,
        properties: stageProperties,
        required: ["title"],
      },
    },
  },
  required: ["stages"],
};
export const systemInstruction = `Show exactly three ordered phases of an ordinary business process, such as agreeing a brief, making a prototype and launching a service. One continuous band carries the first phase on its upper horizontal flight, the second on the middle flight and the third on the lower flight, with two rounded returns and one final forward tip. Each phase directly owns its complete caption. Give stages in the exact supplied order. Each title is distinct and 1–24 characters. Each independently optional description is one specific short action of 1–56 characters; omit unknown details rather than inventing filler or a zero-work claim. Preserve repeated descriptions across phases when supplied. Do not invent dates, counts, duration, effort, success, readiness or completion, and do not turn this ordered process into a cycle, a decision, concurrent work or an inferred dependency. Band dimensions and depth are schematic. ${presentationInstruction("that names the process")}`;
export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish,
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", {
    min: 3,
    max: 3,
    noun: "ordered phases",
  }).map((stage, index) => {
    const field = `stages[${index}]`;
    requireKnownFields(stage, field, stageProperties);
    const title = requiredText(stage.title, `${field}.title`, { max: 24 });
    const description = optionalText(stage.description, `${field}.description`, { max: 56 });
    return { title, ...(description !== undefined && { description }) };
  });
  requireDistinctText(stages.map(({ title }) => title), "Phase titles");
  return { ...presentationText(value), stages };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutSerpentineProcess(parameters, measureText, options);
  return {
    body: React.createElement(SerpentineProcessBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title: parameters.title, subtext: parameters.subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
