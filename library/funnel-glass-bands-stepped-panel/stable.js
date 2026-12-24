import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { GlassBandsBody, layoutGlassBands } from "./funnel-glass-bands-stepped-panel.jsx";

export const id = "funnel-glass-bands-stepped-panel";

const LIMITS = Object.freeze({ stages: { min: 3, max: 6 }, title: 26 });

export const systemInstruction =
  `Show a counted funnel of ${LIMITS.stages.min} to ${LIMITS.stages.max} ordered stages as a glass cone of stacked tiers, first stage at the wide top, each tier running out as a band into a side panel that gives the stage's count, its title, a bar of the count to scale and its conversion from the previous stage. ` +
  "Suits trial and checkout journeys, sales pipelines, hiring, admissions and screening processes, where one cohort narrows stage by stage. " +
  `Give the stages in funnel order. Each stage has a title of 1 to ${LIMITS.title} characters and its supplied count as a whole number. ` +
  "The first count is at least 1 and counts never increase from one stage to the next. Conversion is calculated by the drawing; never supply or invent counts or rates, and keep every supplied count exactly. " +
  "The cone's taper is schematic and shows order only. " +
  presentationInstruction("that names the funnel");

const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  count: { type: "integer", minimum: 0 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array",
      minItems: LIMITS.stages.min,
      maxItems: LIMITS.stages.max,
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "count"] },
    },
  },
  required: ["stages"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Funnel", optional: true },
};

function validStage(stage, index) {
  const path = `stages[${index}]`;
  requireObject(stage, path);
  requireKnownFields(stage, path, stageProperties);
  return {
    title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }),
    count: requiredNumber(stage.count, `${path}.count`, { min: 0, integer: true }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  if (stages[0].count < 1) throw new TypeError("stages[0].count must be at least 1, the cohort every bar and conversion is measured from");
  stages.slice(1).forEach((stage, index) => {
    if (stage.count > stages[index].count) throw new TypeError(`stages[${index + 1}].count must not exceed the previous stage's count`);
  });
  return { ...presentationText(value), stages };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutGlassBands(parameters, measureText, options, localize);
  return {
    body: React.createElement(GlassBandsBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
