import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { BackupBaysBody, layoutBackupBays } from "./architecture-parallel-backup-bays.jsx";

export const id = "architecture-parallel-backup-bays";
const STAGE_COUNT = { min: 2, max: 4, noun: "stages" };
const ROUTE_COUNT = { min: 1, max: 3, noun: "routes" };
const STAGE_LABEL = 22;
const ROUTE_LABEL = 19;
const stageFields = { label: { type: "string", minLength: 1, maxLength: STAGE_LABEL } };
const routeFields = {
  label: { type: "string", minLength: 1, maxLength: ROUTE_LABEL },
  stage: stageFields.label,
  probability: { type: "number", minimum: 0, maximum: 100 },
};

export const systemInstruction = `Show a series of required stages, each with one or more interchangeable routes in its own bay, and derive the availability of each stage and the chain. It suits service delivery, fulfillment, dispatch and other explicitly independent reliability models. Supply ${STAGE_COUNT.min}–${STAGE_COUNT.max} stages in sequence with distinct exact labels up to ${STAGE_LABEL} characters. Supply ${ROUTE_COUNT.min}–${ROUTE_COUNT.max} routes per stage in source order. Each route has a label of up to ${ROUTE_LABEL} characters, an exact stage reference, and a supplied probability of availability from 0 to 100 percent for one shared period. Each stage needs any one of its routes, the chain needs every stage, and the source must assume independent route failures across all stages. Do not infer independence, routes or probabilities. ${presentationInstruction("that names the service chain")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array", minItems: STAGE_COUNT.min, maxItems: STAGE_COUNT.max,
      items: { type: "object", additionalProperties: false, properties: stageFields, required: ["label"] },
    },
    routes: {
      type: "array", minItems: STAGE_COUNT.min * ROUTE_COUNT.min, maxItems: STAGE_COUNT.max * ROUTE_COUNT.max,
      items: { type: "object", additionalProperties: false, properties: routeFields, required: ["label", "stage", "probability"] },
    },
  },
  required: ["stages","routes"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const stages = requireList(input.stages, "stages", STAGE_COUNT).map((entry, index) => {
    const field = `stages[${index}]`;
    requireKnownFields(entry, field, stageFields);
    return { label: requiredExactText(entry.label, `${field}.label`, { max: STAGE_LABEL }) };
  });
  const names = new Set(stages.map(({ label }) => label));
  if (names.size !== stages.length) throw new TypeError("Stage labels must be unique exact values");
  const routes = requireList(input.routes, "routes", { min: fields.routes.minItems, max: fields.routes.maxItems, noun: "routes" }).map((entry, index) => {
    const field = `routes[${index}]`;
    requireKnownFields(entry, field, routeFields);
    const stage = requiredExactText(entry.stage, `${field}.stage`, { max: STAGE_LABEL });
    if (!names.has(stage)) throw new TypeError(`${field}.stage must name a supplied stage`);
    return {
      label: requiredText(entry.label, `${field}.label`, { max: ROUTE_LABEL }),
      stage,
      probability: requiredNumber(entry.probability, `${field}.probability`, { min: routeFields.probability.minimum, max: routeFields.probability.maximum }),
    };
  });
  for (const stage of names) {
    const entries = requireList(routes.filter((route) => route.stage === stage), stage, ROUTE_COUNT);
    requireDistinctText(entries.map(({ label }) => label), `${stage} route labels`);
  }
  return { ...presentationText(input), stages, routes };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBackupBays(parameters, measureText, options, localize);
  return { body: React.createElement(BackupBaysBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
