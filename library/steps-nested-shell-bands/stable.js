import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, optionalUnit, presentationInstruction, presentationText, requireAllOrNone, requireDistinctText,
  requireKnownFields, requireList, requireObject, requiredIcon, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { NestedShellBandsBody, REACH, layoutNestedShellBands } from "./steps-nested-shell-bands.jsx";

export const id = "steps-nested-shell-bands";

const LIMITS = Object.freeze({
  stages: { min: 3, max: 6 },
  label: 24,
  description: 64,
  unit: 16,
  valueLabel: 40,
  minValue: 0.0001,
  maxValue: 1e12,
});

const stageProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  value: {
    type: "number",
    minimum: LIMITS.minValue,
    maximum: LIMITS.maxValue,
    description: "The supplied positive number for this stage in the common unit, before display formatting, such as 54 for 54%. Supply for every stage or for none.",
  },
};

const hubProperties = {
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const systemInstruction = `Show ${LIMITS.stages.min} to ${LIMITS.stages.max} stages that build outward from a shared root as nested bands, like the ridges of a shell: each band rises from the root, bends over a rounded shoulder and runs right to a numbered tab, every outer band wrapping the one inside it, with each stage's label, optional value and description beside its tab and the root's icon in a hexagon at the core. Use for maturity models, growth stages, adoption levels, capability tiers or any progression where each stage builds on the ones before it.
Give the stages in order from the innermost, first stage to the outermost, last one, each with a label of 1 to ${LIMITS.label} characters and a description of 1 to ${LIMITS.description} characters saying specifically what characterizes that stage. Give the hub an icon for the shared root: a Tabler icon that fits (such as tabler:database, tabler:seedling, tabler:building-factory, tabler:users or tabler:rocket) or the thesvg-color logo of a named product, company or technology, taking its -light variant when it has one.
Only when the request supplies a positive number for every stage, give each stage its value, a valueLabel of 1 to ${LIMITS.valueLabel} characters naming what the values measure, and the common unit (such as %, accounts or K USD) when one is supplied; each band's level run is then drawn to scale. Without supplied numbers the band lengths step evenly and show order only; never invent values, units or a valueLabel, and copy supplied numbers exactly.
${presentationInstruction("that names the progression")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: { type: "object", additionalProperties: false, properties: hubProperties, required: ["icon"] },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel, description: "What the stage values measure, such as Decisions backed by data. Only with values." },
    unit: { type: "string", maxLength: LIMITS.unit, description: "The supplied common unit of the values, including any magnitude word. Omit when none is supplied." },
    stages: {
      type: "array",
      minItems: LIMITS.stages.min,
      maxItems: LIMITS.stages.max,
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["label", "description"] },
    },
  },
  required: ["hub", "stages"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
};

function validStage(stage, index) {
  const field = `stages[${index}]`;
  requireObject(stage, field);
  requireKnownFields(stage, field, stageProperties);
  return {
    label: requiredText(stage.label, `${field}.label`, { max: LIMITS.label }),
    description: requiredText(stage.description, `${field}.description`, { max: LIMITS.description }),
    ...(stage.value !== undefined && { value: requiredNumber(stage.value, `${field}.value`, { min: LIMITS.minValue, max: LIMITS.maxValue }) }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireObject(value.hub, "hub");
  requireKnownFields(value.hub, "hub", hubProperties);
  const hub = { icon: requiredIcon(value.hub.icon, "hub.icon") };
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map(validStage);
  requireDistinctText(stages.map((stage) => stage.label), "stage labels");
  requireAllOrNone(stages, "value", "stages[].value must be supplied for every stage or for none");
  const scaled = stages[0].value !== undefined;
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  const valueLabel = optionalText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel });
  if (!scaled && (unit !== undefined || valueLabel !== undefined)) throw new TypeError("unit and valueLabel need a value on every stage");
  if (scaled && valueLabel === undefined) throw new TypeError("valueLabel must name what the stage values measure");
  if (scaled) {
    const values = stages.map((stage) => stage.value), smallest = Math.min(...values), largest = Math.max(...values);
    if (smallest / largest < REACH.min / REACH.max) {
      throw new TypeError(`stage values span too wide a range (${smallest} to ${largest}) to draw to scale; the smallest must be at least ${Math.ceil(REACH.min / REACH.max * 100)}% of the largest`);
    }
  }
  return {
    ...presentationText(value),
    hub,
    ...(valueLabel !== undefined && { valueLabel }),
    ...(unit !== undefined && { unit }),
    stages,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutNestedShellBands(parameters, measureText, options, localize);
  return {
    body: React.createElement(NestedShellBandsBody, { layout, options, hubIcon: parameters.hub.icon }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
