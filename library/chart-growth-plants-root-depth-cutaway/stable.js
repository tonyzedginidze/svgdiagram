import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { GrowthPlantsBody, layoutGrowthPlants } from "./chart-growth-plants-root-depth-cutaway.jsx";

export const id = "chart-growth-plants-root-depth-cutaway";

const LIMITS = Object.freeze({ stages: { min: 3, max: 6 }, label: 16, title: 24, description: 72, valueLabel: 32, rootLabel: 32, prefix: 3, suffix: 12 });

export const systemInstruction = `Show ${LIMITS.stages.min} to ${LIMITS.stages.max} ordered stages as plants growing left to right above a soil cross-section: each plant's height above the ground line is its visible result on one shared scale, and its root depth below the ground is the investment behind it on the same scale. Use for growth that rests on hidden effort: a startup's revenue on its capital invested, a product's revenue on its development spend, customer spend on marketing spend, a team's billable hours on training hours.
Give the stages in order, each with a label of 1 to ${LIMITS.label} characters (a period or stage name as written, such as Year 2 or Seed), a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what happens in that stage, a value (the visible result, a number of zero or more) and a rootValue (the investment, a number of zero or more). Every value and rootValue shares one unit and magnitude (such as $M), since both are drawn on one scale; take them from the request and never invent or estimate them.
valueLabel (1 to ${LIMITS.valueLabel} characters) names the result measure, such as Annual revenue; rootLabel (1 to ${LIMITS.rootLabel} characters) names the investment measure, such as Capital invested to date. Optional prefix up to ${LIMITS.prefix} characters (such as $) and suffix up to ${LIMITS.suffix} characters (such as M or hours) preserve the shared unit; omit an unknown unit.
${presentationInstruction("that names the growth and what feeds it")}`;

const stageProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  value: { type: "number", minimum: 0 },
  rootValue: { type: "number", minimum: 0 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array", minItems: LIMITS.stages.min, maxItems: LIMITS.stages.max,
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["label", "title", "description", "value", "rootValue"] },
    },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    rootLabel: { type: "string", minLength: 1, maxLength: LIMITS.rootLabel },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
  },
  required: ["stages", "valueLabel", "rootLabel"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "cardShape", "cardFill", "borderWeight", "shadow"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validStage(stage, index) {
  const path = `stages[${index}]`;
  requireObject(stage, path);
  requireKnownFields(stage, path, stageProperties);
  return {
    label: requiredText(stage.label, `${path}.label`, { max: LIMITS.label }),
    title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(stage.description, `${path}.description`, { max: LIMITS.description }),
    value: requiredNumber(stage.value, `${path}.value`, { min: 0 }),
    rootValue: requiredNumber(stage.rootValue, `${path}.rootValue`, { min: 0 }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map((stage) => stage.label), "stage labels");
  const units = Object.fromEntries([["prefix", LIMITS.prefix], ["suffix", LIMITS.suffix]]
    .map(([field, max]) => [field, optionalUnit(value[field], field, { max })])
    .filter(([, unit]) => unit !== undefined));
  return {
    ...presentationText(value),
    stages,
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    rootLabel: requiredText(value.rootLabel, "rootLabel", { max: LIMITS.rootLabel }),
    ...units,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutGrowthPlants(parameters, measureText, options, localize);
  return { body: React.createElement(GrowthPlantsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
