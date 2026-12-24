import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, optionalUnit, presentationInstruction, presentationText, requireAllOrNone, requireDistinctText,
  requireKnownFields, requireList, requireObject, requiredIcon, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { RibbonClimbingSpheresBody, layoutRibbonClimbingSpheres } from "./steps-ribbon-climbing-spheres.jsx";

export const id = "steps-ribbon-climbing-spheres";

const LIMITS = Object.freeze({
  steps: { min: 3, max: 6 },
  label: 26,
  description: 72,
  unit: 16,
  valueLabel: 40,
  minValue: 0,
  maxValue: 1e12,
});

const stepProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
  value: {
    type: "number",
    minimum: LIMITS.minValue,
    maximum: LIMITS.maxValue,
    description: "The supplied non-negative number for this step in the common unit, before display formatting, such as 17 for 17%. Supply for every step or for none.",
  },
};

export const systemInstruction = `Show ${LIMITS.steps.min} to ${LIMITS.steps.max} steps of an ascent as shaded spheres rising from left to right above a shared floor, each sphere's height above the floor showing its step's level, with a ribbon climbing from sphere to sphere and wrapping round each one. Use for maturity levels, cumulative savings or adoption at each stage, career or certification levels, growth milestones, or any progression where each step reaches a higher level.
Give the steps in order from the first, lowest step to the last, each with a distinct label of 1 to ${LIMITS.label} characters, a description of 1 to ${LIMITS.description} characters saying specifically what the step involves, and an icon: a Tabler icon that fits (such as tabler:eye, tabler:tags, tabler:rocket, tabler:users or tabler:chart-line) or the thesvg-color logo of a named product, company or technology, taking its -light variant when it has one.
Only when the request supplies a non-negative number for every step, give each step its value, a valueLabel of 1 to ${LIMITS.valueLabel} characters naming what the values measure, and the common unit (such as %, users or K USD) when one is supplied; each sphere's height is then drawn to scale. Without supplied numbers the spheres rise in equal steps that show order only; never invent values, units or a valueLabel, and copy supplied numbers exactly.
${presentationInstruction("that names the ascent")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel, description: "What the step values measure, such as Cumulative savings on cloud spend. Only with values." },
    unit: { type: "string", maxLength: LIMITS.unit, description: "The supplied common unit of the values, including any magnitude word. Omit when none is supplied." },
    steps: {
      type: "array",
      minItems: LIMITS.steps.min,
      maxItems: LIMITS.steps.max,
      items: { type: "object", additionalProperties: false, properties: stepProperties, required: ["label", "description", "icon"] },
    },
  },
  required: ["steps"],
};

// Each step's color says which ribbon segment wraps which sphere, so the steps always take distinct palette colors.
export const options = {
  palette: DESIGN_STYLE_OPTIONS.palette,
};

function validStep(step, index) {
  const field = `steps[${index}]`;
  requireObject(step, field);
  requireKnownFields(step, field, stepProperties);
  return {
    label: requiredText(step.label, `${field}.label`, { max: LIMITS.label }),
    description: requiredText(step.description, `${field}.description`, { max: LIMITS.description }),
    icon: requiredIcon(step.icon, `${field}.icon`),
    ...(step.value !== undefined && { value: requiredNumber(step.value, `${field}.value`, { min: LIMITS.minValue, max: LIMITS.maxValue }) }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const steps = requireList(value.steps, "steps", { ...LIMITS.steps, noun: "steps" }).map(validStep);
  requireDistinctText(steps.map((step) => step.label), "step labels");
  requireAllOrNone(steps, "value", "steps[].value must be supplied for every step or for none");
  const scaled = steps[0].value !== undefined;
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  const valueLabel = optionalText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel });
  if (!scaled && (unit !== undefined || valueLabel !== undefined)) throw new TypeError("unit and valueLabel need a value on every step");
  if (scaled && valueLabel === undefined) throw new TypeError("valueLabel must name what the step values measure");
  if (scaled && !steps.some((step) => step.value > 0)) throw new TypeError("At least one step value must be above zero to set the height scale");
  return {
    ...presentationText(value),
    ...(valueLabel !== undefined && { valueLabel }),
    ...(unit !== undefined && { unit }),
    steps,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRibbonClimbingSpheres(parameters, measureText, localize);
  return {
    body: React.createElement(RibbonClimbingSpheresBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
