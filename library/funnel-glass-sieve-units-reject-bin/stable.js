import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { GlassSieveFunnelBody, layoutGlassSieveFunnel } from "./funnel-glass-sieve-units-reject-bin.jsx";

export const id = "funnel-glass-sieve-units-reject-bin";

// Dots per stage: the first stage holds at most dots.max, so the funnel and the bin stay one compact slide.
const LIMITS = Object.freeze({ stages: [3, 5], title: 22, unit: 16, lostLabel: 20, dots: { min: 1, max: 60 }, markValue: 1e9 });

export const systemInstruction = `Show ${LIMITS.stages[0]} to ${LIMITS.stages[1]} stages of one cohort narrowing through a funnel, drawn as a glass funnel whose stacked bands hold exactly one dot per counted unit, separated by sieve plates, with every unit lost between stages collected in a glass bin beside it, stacked by the stage it left. Use it for a sales lead funnel, job applicants through hiring rounds, grant proposals through review, or sign-ups through onboarding.
Give unit, the plural noun of what is counted (such as leads or applicants), 1 to ${LIMITS.unit} characters. Give lostLabel, 1 to ${LIMITS.lostLabel} characters, naming the units that drop out, in the request's terms (such as Filtered out or Not hired).
Give markValue, the whole number of units one dot stands for (1 when each dot is one unit). Give the stages in order, each with a distinct title of 1 to ${LIMITS.title} characters and value, the supplied whole count in that stage. Counts never increase from one stage to the next, each is a multiple of markValue, and value divided by markValue is ${LIMITS.dots.min} to ${LIMITS.dots.max} for every stage. Losses, the bin total and conversion rates are derived. Never invent, estimate, round or rescale counts.
${presentationInstruction("that names the funnel")}`;

const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  value: { type: "integer", minimum: 1, description: "Supplied whole count in this stage, a multiple of markValue." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Plural noun for what is counted, such as leads." },
    lostLabel: { type: "string", minLength: 1, maxLength: LIMITS.lostLabel, description: "Heading over the bin of units lost between stages." },
    markValue: { type: "integer", minimum: 1, maximum: LIMITS.markValue, description: "Units one dot stands for; it divides every stage value." },
    stages: {
      type: "array", minItems: LIMITS.stages[0], maxItems: LIMITS.stages[1], description: "Stages in order, counts never increasing.",
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "value"] },
    },
  },
  required: ["unit", "lostLabel", "markValue", "stages"],
};

export const options = {
  accent: { type: "color", label: "Stage accent", optional: true },
  ...Object.fromEntries(["colors", "palette", "typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validStage(stage, index, markValue) {
  const path = `stages[${index}]`;
  requireObject(stage, path);
  requireKnownFields(stage, path, stageProperties);
  const value = requiredNumber(stage.value, `${path}.value`, { min: 1, integer: true });
  if (value % markValue) throw new TypeError(`${path}.value ${value} is not a whole number of dots at ${markValue} per dot; choose a markValue that divides every count`);
  const dots = value / markValue;
  if (dots < LIMITS.dots.min || dots > LIMITS.dots.max) {
    throw new TypeError(`${path}.value gives ${dots} dots; choose a markValue that gives ${LIMITS.dots.min} to ${LIMITS.dots.max} dots per stage`);
  }
  return { title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }), value };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const markValue = requiredNumber(value.markValue, "markValue", { min: 1, max: LIMITS.markValue, integer: true });
  const stages = requireList(value.stages, "stages", { min: LIMITS.stages[0], max: LIMITS.stages[1], noun: "stages" }).map((stage, index) => validStage(stage, index, markValue));
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  stages.forEach((stage, index) => {
    if (index && stage.value > stages[index - 1].value) throw new TypeError("Stage counts must not increase from one stage to the next; preserve the supplied counts");
  });
  return {
    ...presentationText(value),
    unit: requiredText(value.unit, "unit", { max: LIMITS.unit }),
    lostLabel: requiredText(value.lostLabel, "lostLabel", { max: LIMITS.lostLabel }),
    markValue,
    stages,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutGlassSieveFunnel(parameters, measureText, options, localize);
  return { body: React.createElement(GlassSieveFunnelBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
