import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction,
  presentationText, requireAllOrNone, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { FunnelVortexBody, layoutFunnelVortex } from "./funnel-vortex-rings.jsx";

export const id = "funnel-vortex-rings";

const INPUT_FIELDS = {
  label: { type: "string", minLength: 1, maxLength: 26 },
};

const STAGE_FIELDS = {
  title: { type: "string", minLength: 1, maxLength: 28 },
  description: { type: "string", minLength: 1, maxLength: 76 },
  value: {
    type: "number",
    description: "Optional positive quantity at this stage, non-increasing from top to bottom; supply for every stage or none.",
  },
};

const OUTCOME_FIELDS = {
  label: { type: "string", minLength: 1, maxLength: 32 },
};

export const systemInstruction = `Show a vertical nested 3D vortex funnel with two or three top feed inputs, three to six progressively narrower stages, and an optional outcome below the final spout.
Give inputs two or three short source labels (1 to 26 characters).
Give stages three to six ordered entries from broadest top stage to narrowest bottom stage, each with a title (1 to 28 characters) and a concise description (1 to 76 characters).
Only include numeric stage values when the request supplies counts or amounts for every stage; values must be positive and non-increasing from top to bottom, with an optional shared unit (1 to 16 characters). Never invent numbers or percentages.
Include outcome only when the request names a final result (1 to 32 characters). ${presentationInstruction("that names the funnel")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    inputs: {
      type: "array",
      minItems: 2,
      maxItems: 3,
      items: {
        type: "object",
        additionalProperties: false,
        properties: INPUT_FIELDS,
        required: ["label"],
      },
    },
    unit: {
      type: "string",
      minLength: 1,
      maxLength: 16,
      description: "Optional unit shared by stage values, such as accounts or USD; supply only when stages include value.",
    },
    stages: {
      type: "array",
      minItems: 3,
      maxItems: 6,
      items: {
        type: "object",
        additionalProperties: false,
        properties: STAGE_FIELDS,
        required: ["title", "description"],
      },
    },
    outcome: {
      type: "object",
      additionalProperties: false,
      properties: OUTCOME_FIELDS,
      required: ["label"],
    },
  },
  required: ["inputs", "stages"],
};

export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish,
  accent: { type: "color", label: "Accent", optional: true },
};

function validInput(item, index) {
  const field = `inputs[${index}]`;
  requireKnownFields(item, field, INPUT_FIELDS);
  return {
    label: requiredText(item.label, `${field}.label`, { max: 26 }),
  };
}

function validStage(stage, index) {
  const field = `stages[${index}]`;
  requireKnownFields(stage, field, STAGE_FIELDS);
  const entry = {
    title: requiredText(stage.title, `${field}.title`, { max: 28 }),
    description: requiredText(stage.description, `${field}.description`, { max: 76 }),
  };
  if (stage.value !== undefined) {
    entry.value = requiredNumber(stage.value, `${field}.value`, { positive: true });
  }
  return entry;
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const inputs = requireList(value.inputs, "inputs", { min: 2, max: 3, noun: "inputs" }).map(validInput);
  const stages = requireList(value.stages, "stages", { min: 3, max: 6, noun: "stages" }).map(validStage);
  requireAllOrNone(stages, "value", "stages[].value must be supplied for every stage or for none");
  const hasValues = stages[0].value !== undefined;
  if (hasValues) {
    for (let i = 1; i < stages.length; i += 1) {
      if (stages[i].value > stages[i - 1].value) {
        throw new TypeError(`stages[${i}].value (${stages[i].value}) must not exceed stages[${i - 1}].value (${stages[i - 1].value})`);
      }
    }
  }
  const unit = optionalUnit(value.unit, "unit", { max: 16 });
  if (unit !== undefined && !hasValues) {
    throw new TypeError("unit requires numeric stage values");
  }
  let outcome;
  if (value.outcome !== undefined) {
    requireObject(value.outcome, "outcome");
    requireKnownFields(value.outcome, "outcome", OUTCOME_FIELDS);
    outcome = { label: requiredText(value.outcome.label, "outcome.label", { max: 32 }) };
  }
  return {
    ...presentationText(value),
    inputs,
    stages,
    ...(unit !== undefined ? { unit } : {}),
    ...(outcome !== undefined ? { outcome } : {}),
  };
}

export function render({ title, subtext, inputs, stages, unit, outcome }, { measureText, options: renderOptions, label: localize = englishLabels }) {
  const layout = layoutFunnelVortex({ inputs, stages, unit, outcome }, measureText, renderOptions, localize);
  return {
    body: React.createElement(FunnelVortexBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
