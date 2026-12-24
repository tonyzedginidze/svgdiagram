import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { MeshScreensBody, layoutMeshScreens } from "./process-mesh-screens-unit-dots-pass-hold.jsx";

export const id = "process-mesh-screens-unit-dots-pass-hold";

// The starting count draws at most dots.max dots, which every screen's held stack and every gap's floor can hold.
const LIMITS = Object.freeze({ stages: [2, 4], title: 24, unit: 16, outcomeLabel: 24, dots: { min: 1, max: 40 }, markValue: 1e9 });

export const systemInstruction = `Show one cohort passing through ${LIMITS.stages[0]} to ${LIMITS.stages[1]} filter screens in order, drawn as upright framed mesh screens standing in a row on a floor, with exactly one dot per counted unit before, between and after the screens; the units each screen holds back rest against its front, and the survivors of the last screen ride on an arrow to the outcome. Use it for candidates through hiring screens, vendors through a shortlist, ideas through funding filters, or applications through eligibility checks.
Give unit, the plural noun of what is counted (such as candidates or vendors), 1 to ${LIMITS.unit} characters. Give markValue, the whole number of units one dot stands for (1 when each dot is one unit). Give startCount, the supplied whole count entering the first screen. Give outcomeLabel, 1 to ${LIMITS.outcomeLabel} characters, naming what the units that pass every screen become, in the request's terms (such as Offers extended or Shortlisted).
Give the screens as stages in order, each with a distinct title of 1 to ${LIMITS.title} characters naming its criterion and value, the supplied whole count that passes it. Counts never increase from startCount through each stage, every count is a multiple of markValue, and startCount divided by markValue is ${LIMITS.dots.min} to ${LIMITS.dots.max}; every stage passes at least one dot. Held-back counts are derived. Never invent, estimate, round or rescale counts.
${presentationInstruction("that names the screening process")}`;

const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title, description: "The criterion this screen applies." },
  value: { type: "integer", minimum: 1, description: "Supplied whole count that passes this screen, a multiple of markValue." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Plural noun for what is counted, such as candidates." },
    markValue: { type: "integer", minimum: 1, maximum: LIMITS.markValue, description: "Units one dot stands for; it divides every count." },
    startCount: { type: "integer", minimum: 1, description: "Supplied whole count entering the first screen, a multiple of markValue." },
    outcomeLabel: { type: "string", minLength: 1, maxLength: LIMITS.outcomeLabel, description: "What the units passing every screen become, such as Shortlisted." },
    stages: {
      type: "array", minItems: LIMITS.stages[0], maxItems: LIMITS.stages[1], description: "Screens in order, counts never increasing.",
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "value"] },
    },
  },
  required: ["unit", "markValue", "startCount", "outcomeLabel", "stages"],
};

export const options = {
  accent: { type: "color", label: "Unit accent", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function wholeDots(value, path, markValue) {
  if (value % markValue) throw new TypeError(`${path} ${value} is not a whole number of dots at ${markValue} per dot; choose a markValue that divides every count`);
  return value / markValue;
}

function validStage(stage, index, markValue) {
  const path = `stages[${index}]`;
  requireObject(stage, path);
  requireKnownFields(stage, path, stageProperties);
  const value = requiredNumber(stage.value, `${path}.value`, { min: 1, integer: true });
  wholeDots(value, `${path}.value`, markValue);
  return { title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }), value };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const markValue = requiredNumber(value.markValue, "markValue", { min: 1, max: LIMITS.markValue, integer: true });
  const startCount = requiredNumber(value.startCount, "startCount", { min: 1, integer: true });
  const dots = wholeDots(startCount, "startCount", markValue);
  if (dots < LIMITS.dots.min || dots > LIMITS.dots.max) {
    throw new TypeError(`startCount gives ${dots} dots; choose a markValue that gives ${LIMITS.dots.min} to ${LIMITS.dots.max} dots`);
  }
  const stages = requireList(value.stages, "stages", { min: LIMITS.stages[0], max: LIMITS.stages[1], noun: "stages" }).map((stage, index) => validStage(stage, index, markValue));
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  [startCount, ...stages.map((stage) => stage.value)].forEach((count, index, counts) => {
    if (index && count > counts[index - 1]) throw new TypeError("Counts must not increase from startCount through each stage; preserve the supplied counts");
  });
  return {
    ...presentationText(value),
    unit: requiredText(value.unit, "unit", { max: LIMITS.unit }),
    markValue,
    startCount,
    outcomeLabel: requiredText(value.outcomeLabel, "outcomeLabel", { max: LIMITS.outcomeLabel }),
    stages,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutMeshScreens(parameters, measureText, options, localize);
  return { body: React.createElement(MeshScreensBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
