import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { SerpentineDiscsBody, layoutSerpentineDiscs } from "./funnel-serpentine-shrinking-discs.jsx";

export const id = "funnel-serpentine-shrinking-discs";

// minShare: the smallest last-to-first ratio whose disc still reads as a disc beside the first one at area scale.
const LIMITS = Object.freeze({ stages: { min: 3, max: 6 }, label: 24, heading: 32, minShare: 0.04 });

export const systemInstruction =
  `Show a shrinking sequence of ${LIMITS.stages.min} to ${LIMITS.stages.max} stages as a row of discs whose areas are proportional to each stage's count, woven together by one thick ribbon that wraps alternately over the top and under the bottom of the discs, with each stage's name and its derived drop from the previous stage beside its disc. ` +
  "Suits conversion funnels, sales pipelines, hiring funnels, cohort retention, attrition through a program and any count that only falls or holds from one stage to the next. " +
  `valueLabel, 1 to ${LIMITS.heading} characters, names what the counts are, such as Accounts reaching each stage. ` +
  `dropLabel, 1 to ${LIMITS.heading} characters, names the derived share each stage loses from the previous one, rounded, such as Lost vs previous stage, rounded. ` +
  `Give the stages in their order. Each stage has a label of 1 to ${LIMITS.label} characters and a value: the whole-number count at that stage, greater than zero and never more than the previous stage's value. ` +
  `The last value must be at least ${LIMITS.minShare * 100}% of the first. Use only counts the request gives; never invent or estimate them. ` +
  presentationInstruction("that names the shrinking sequence");

const stageProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "integer", minimum: 1, description: "Whole-number count at this stage, never more than the previous stage's value; 1240 means 1,240." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    dropLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    stages: {
      type: "array",
      minItems: LIMITS.stages.min,
      maxItems: LIMITS.stages.max,
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["label", "value"] },
    },
  },
  required: ["valueLabel", "dropLabel", "stages"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  accent: { type: "color", label: "Accent", optional: true },
};

function validStage(stage, index) {
  const path = `stages[${index}]`;
  requireObject(stage, path);
  requireKnownFields(stage, path, stageProperties);
  return {
    label: requiredText(stage.label, `${path}.label`, { max: LIMITS.label }),
    value: requiredNumber(stage.value, `${path}.value`, { min: 1, integer: true }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const valueLabel = requiredText(value.valueLabel, "valueLabel", { max: LIMITS.heading });
  const dropLabel = requiredText(value.dropLabel, "dropLabel", { max: LIMITS.heading });
  requireDistinctText([valueLabel, dropLabel], "valueLabel and dropLabel");
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map((stage) => stage.label), "stage labels");
  stages.slice(1).forEach((stage, index) => {
    if (stage.value > stages[index].value) {
      throw new TypeError(`stages[${index + 1}].value (${stage.value}) is more than stages[${index}].value (${stages[index].value}); each stage's count must not exceed the previous one`);
    }
  });
  if (stages.at(-1).value < stages[0].value * LIMITS.minShare) {
    throw new TypeError(`The last stage's value must be at least ${LIMITS.minShare * 100}% of the first stage's value to draw both discs at one area scale`);
  }
  return { ...presentationText(value), valueLabel, dropLabel, stages };
}

export function render(parameters, { measureText, options: renderOptions, label: localize = englishLabels }) {
  const layout = layoutSerpentineDiscs(parameters, measureText, renderOptions, localize);
  return {
    body: React.createElement(SerpentineDiscsBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
