import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredText,
} from "svgdiagram-ai/kit";
import { TubeSectionsBody, layoutTubeSections } from "./funnel-tube-sections-waist-volume-diameters.jsx";

export const id = "funnel-tube-sections-waist-volume-diameters";

// A stage under one part in minShareOf of the largest draws as a tube too thin to read at the shared scale.
const LIMITS = Object.freeze({ stages: { min: 4, max: 7 }, name: 26, prefix: 3, suffix: 12, minShareOf: 10 });

export const systemInstruction = `Show ${LIMITS.stages.min} to ${LIMITS.stages.max} stages left to right as one horizontal tube that narrows to a waist and widens again: each stage is a tube section whose diameter is drawn to scale with its volume, a short conical joint links neighbouring stages, an arrow under each joint shows the net change (what left or what joined), and the tube ends in an arrowhead. Use for diverge-converge-diverge innovation pipelines, a platform migration that dips and recovers, hub-and-spoke logistics consolidating then fanning out, or a talent pipeline that narrows and grows again.
Give stages in the supplied order, each with a distinct name of 1 to ${LIMITS.name} characters and a finite value above zero in one common quantity and unit. Values must fall strictly from stage to stage down to one waist stage and then rise strictly to the last stage, so the waist is neither the first nor the last stage and no two neighbours are equal; the smallest is at least 1/${LIMITS.minShareOf} of the largest. Optional prefix of 1 to ${LIMITS.prefix} characters is the common currency marker; optional suffix of 1 to ${LIMITS.suffix} characters is the common unit or magnitude. Values come only from the request; never invent, round or estimate numbers, and never add a stage.
${presentationInstruction("that names what flows through the stages")}`;

const stageProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  value: { type: "number", exclusiveMinimum: 0 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    stages: { type: "array", minItems: LIMITS.stages.min, maxItems: LIMITS.stages.max, items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["name", "value"] } },
  },
  required: ["stages"],
};

export const options = Object.fromEntries(["colors", "palette", "typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validStage(stage, index) {
  const path = `stages[${index}]`;
  requireObject(stage, path);
  requireKnownFields(stage, path, stageProperties);
  if (!Number.isFinite(stage.value) || stage.value <= 0) throw new TypeError(`${path}.value must be a finite number above zero`);
  return { name: requiredText(stage.name, `${path}.name`, { max: LIMITS.name }), value: stage.value };
}

function requireWaist(values) {
  const waist = values.indexOf(Math.min(...values));
  if (waist === 0 || waist === values.length - 1) throw new TypeError("stages must narrow to a waist and widen again: the smallest value can be neither the first nor the last stage");
  values.slice(1).forEach((value, index) => {
    const falling = index + 1 <= waist;
    if (falling ? !(value < values[index]) : !(value > values[index])) {
      throw new TypeError(`stages[${index + 1}].value must be ${falling ? "below" : "above"} stages[${index}].value: values fall strictly to the waist stage and then rise strictly`);
    }
  });
  if (Math.min(...values) * LIMITS.minShareOf < Math.max(...values)) throw new TypeError(`the smallest stage value is under 1/${LIMITS.minShareOf} of the largest, too thin to draw at the shared scale`);
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map((stage) => stage.name), "stage names");
  requireWaist(stages.map((stage) => stage.value));
  const fields = {};
  for (const key of ["prefix", "suffix"]) {
    const text = optionalText(value[key], key, { max: LIMITS[key] });
    if (text !== undefined) fields[key] = text;
  }
  return { ...presentationText(value), ...fields, stages };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutTubeSections(parameters, measureText, options, localize);
  return { body: React.createElement(TubeSectionsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
