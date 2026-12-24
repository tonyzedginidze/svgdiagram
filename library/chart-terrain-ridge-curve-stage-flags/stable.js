import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { TerrainRidgeBody, layoutTerrainRidge } from "./chart-terrain-ridge-curve-stage-flags.jsx";

export const id = "chart-terrain-ridge-curve-stage-flags";

// A phase must span at least minPhase points of the horizontal scale so its title fits on its band of the plinth.
const LIMITS = Object.freeze({ stages: { min: 4, max: 7 }, phases: { min: 2, max: 4 }, title: 24, description: 64, phaseTitle: 18, axis: 24, minPhase: 15 });

export const systemInstruction = `Show a journey as a solid terrain: one smooth ridge through ${LIMITS.stages.min} to ${LIMITS.stages.max} stages placed by two supplied 0–100 scores, horizontal progress (such as experience or time invested) and height (such as confidence, morale or adoption), with a flag at each stage and named phases as colored bands along the base. Use for learning curves and the confidence journey of a new skill, new-hire ramp-up, tool or change adoption, entering a new market, or recovering after a setback.
xAxis.label (up to ${LIMITS.axis} characters) names the horizontal scale and yAxis.label (up to ${LIMITS.axis}) the vertical one; both run from 0 to 100.
Give the stages in order of strictly increasing x, each with a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what happens there, x and y as numbers from 0 to 100. Give ${LIMITS.phases.min} to ${LIMITS.phases.max} phases from left to right, each with a title of 1 to ${LIMITS.phaseTitle} characters and end, the x where it ends: ends strictly increase, the first phase starts at 0, the last ends at 100, and each spans at least ${LIMITS.minPhase}. Take positions from the request, or place them only where the request states the stages' relative level; never invent precise measurements.
${presentationInstruction("that names the journey")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const scoreSchema = { type: "number", minimum: 0, maximum: 100 };
const stageProperties = { title: textSchema(LIMITS.title), description: textSchema(LIMITS.description), x: scoreSchema, y: scoreSchema };
const phaseProperties = { title: textSchema(LIMITS.phaseTitle), end: scoreSchema };
const axisProperties = { label: textSchema(LIMITS.axis) };
const axisSchema = { type: "object", additionalProperties: false, properties: axisProperties, required: ["label"] };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    xAxis: axisSchema,
    yAxis: axisSchema,
    stages: { type: "array", minItems: LIMITS.stages.min, maxItems: LIMITS.stages.max, items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "description", "x", "y"] } },
    phases: { type: "array", minItems: LIMITS.phases.min, maxItems: LIMITS.phases.max, items: { type: "object", additionalProperties: false, properties: phaseProperties, required: ["title", "end"] } },
  },
  required: ["xAxis", "yAxis", "stages", "phases"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validAxis(axis, path) {
  requireKnownFields(axis, path, axisProperties);
  return { label: requiredText(axis.label, `${path}.label`, { max: LIMITS.axis }) };
}

function validStage(stage, index, stages) {
  const path = `stages[${index}]`;
  requireObject(stage, path);
  requireKnownFields(stage, path, stageProperties);
  const x = requiredNumber(stage.x, `${path}.x`, { min: 0, max: 100 });
  if (index && !(x > stages[index - 1].x)) throw new TypeError(`${path}.x must be greater than the previous stage's x; give stages in order of increasing x`);
  return {
    title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }), description: requiredText(stage.description, `${path}.description`, { max: LIMITS.description }),
    x, y: requiredNumber(stage.y, `${path}.y`, { min: 0, max: 100 }),
  };
}

function validPhase(phase, index, previous, count) {
  const path = `phases[${index}]`;
  requireObject(phase, path);
  requireKnownFields(phase, path, phaseProperties);
  const end = requiredNumber(phase.end, `${path}.end`, { min: 0, max: 100 });
  const start = index ? previous[index - 1].end : 0;
  if (end - start < LIMITS.minPhase) throw new TypeError(`${path} must span at least ${LIMITS.minPhase} of the horizontal scale, from ${start}`);
  if (index === count - 1 && end !== 100) throw new TypeError(`${path}.end must be 100: the last phase ends at the end of the scale`);
  return { title: requiredText(phase.title, `${path}.title`, { max: LIMITS.phaseTitle }), end };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stageList = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" });
  const stages = stageList.reduce((valid, stage, index) => [...valid, validStage(stage, index, valid)], []);
  const phaseList = requireList(value.phases, "phases", { ...LIMITS.phases, noun: "phases" });
  const phases = phaseList.reduce((valid, phase, index) => [...valid, validPhase(phase, index, valid, phaseList.length)], []);
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  requireDistinctText(phases.map((phase) => phase.title), "phase titles");
  return { ...presentationText(value), xAxis: validAxis(value.xAxis, "xAxis"), yAxis: validAxis(value.yAxis, "yAxis"), stages, phases };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutTerrainRidge(parameters, measureText, options, localize);
  return { body: React.createElement(TerrainRidgeBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
