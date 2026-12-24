import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { ConsolidatingClustersBody, layoutConsolidatingClusters } from "./process-isometric-unit-cubes-consolidating-clusters.jsx";

export const id = "process-isometric-unit-cubes-consolidating-clusters";

const LIMITS = Object.freeze({ stages: { min: 2, max: 4 }, label: 32, description: 64, unit: 20, count: 64 });

export const systemInstruction = `Show consolidation in stages as a row of isometric clusters, each built from exactly as many unit cubes as its stage counts, so fewer, larger cubes fill the same volume as the count falls and the last stage of one is a single solid cube. Use for any consolidation with real counts: IT systems merged onto shared platforms, suppliers rationalized to a preferred few, teams or offices merged, data sources folded into one warehouse, product lines simplified.
Give unit, the plural noun for what is counted (1 to ${LIMITS.unit} characters, such as systems or suppliers); stages, ${LIMITS.stages.min} to ${LIMITS.stages.max} stages from the most fragmented first to the most integrated last, each with label naming the stage (1 to ${LIMITS.label} characters), count, the supplied whole number of units at that stage (1 to ${LIMITS.count}), smaller at every stage than at the one before, and description, a specific short phrase saying what the stage changes (1 to ${LIMITS.description} characters). Use only supplied counts; never invent, estimate or round them. The differences between stages are derived from the counts.
${presentationInstruction("that names what is being consolidated")}`;

const stageProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  count: { type: "integer", minimum: 1, maximum: LIMITS.count, description: "Supplied whole number of units at this stage, smaller than the stage before." },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Plural noun for what is counted." },
    stages: {
      type: "array", minItems: LIMITS.stages.min, maxItems: LIMITS.stages.max, description: "Most fragmented stage first, most integrated last.",
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["label", "count", "description"] },
    },
  },
  required: ["unit", "stages"],
};

export const options = {
  accent: { type: "color", label: "Cube accent", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validStage(stage, index, before) {
  const path = `stages[${index}]`;
  requireKnownFields(stage, path, stageProperties);
  const count = requiredNumber(stage.count, `${path}.count`, { min: 1, max: LIMITS.count, integer: true });
  if (before && count >= before.count) throw new TypeError(`${path}.count ${count} must be smaller than the stage before (${before.count}): list stages from the most fragmented to the most integrated`);
  return { label: requiredText(stage.label, `${path}.label`, { max: LIMITS.label }), count, description: requiredText(stage.description, `${path}.description`, { max: LIMITS.description }) };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = [];
  requireList(value.stages, "stages", { min: LIMITS.stages.min, max: LIMITS.stages.max, noun: "stages" }).forEach((stage, index) => stages.push(validStage(stage, index, stages[index - 1])));
  requireDistinctText(stages.map((stage) => stage.label), "stage labels");
  return { ...presentationText(value), unit: requiredText(value.unit, "unit", { max: LIMITS.unit }), stages };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutConsolidatingClusters(parameters, measureText, options, localize);
  return { body: React.createElement(ConsolidatingClustersBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
