import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireAllOrNone,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredIcon,
  requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { TIER, AscendingCylinderTiersBody, layoutAscendingCylinderTiers } from "./steps-ascending-cylinder-tiers.jsx";

export const id = "steps-ascending-cylinder-tiers";

const LIMITS = Object.freeze({
  minSteps: 3,
  maxSteps: 6,
  label: 26,
  description: 96,
  unit: 16,
  minValue: 0.0001,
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
    description: "The supplied numeric value in the supplied unit, before display formatting. Use its exact magnitude. Supply for every step or for none.",
  },
};

export const systemInstruction =
  "Show three to six progressive stages or maturity tiers as an ascending diagonal staircase of overlapping 3D cylindrical discs " +
  "climbing from bottom-left to top-right, paired with stair-stepped right-hand callout cards. Each cylinder displays its icon on the " +
  "exposed top face and its two-digit step index on the curved front wall. " +
  `Give ${LIMITS.minSteps} to ${LIMITS.maxSteps} steps in ascending order from lowest base to highest peak, each with a distinct label ` +
  `(1–${LIMITS.label} characters), a specific, informative description (1–${LIMITS.description} characters), and a supported icon. ` +
  "Optionally include a positive numeric value for every step (all or none) and an optional short unit (such as K USD, pts, or %) " +
  "only when numeric values are supplied in the request; never invent numbers or units. " +
  "Copy each supplied number and its common unit as written. Units can include a scale. Never rescale, round, or convert a supplied number. " +
  "When values are supplied, each cylinder's wall height scales proportionally to its value. " +
  "Preserve the supplied step order and wording. " +
  "Icons: use a fitting Tabler icon such as tabler:rocket, tabler:users, tabler:building, tabler:shield-check, tabler:world or tabler:chart-line, " +
  "or a supported thesvg-color logo (-light variant when available) for a named product, company or technology. " +
  presentationInstruction("that names the ascending progression or maturity ladder");

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {
      type: "string",
      maxLength: LIMITS.unit,
      description: "The supplied common unit, including any magnitude word. Omit when the request provides no unit.",
    },
    steps: {
      type: "array",
      minItems: LIMITS.minSteps,
      maxItems: LIMITS.maxSteps,
      items: {
        type: "object",
        additionalProperties: false,
        properties: stepProperties,
        required: ["label", "description", "icon"],
      },
    },
  },
  required: ["steps"],
};

export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Accent", optional: true },
};

function validStep(step, index) {
  const field = `steps[${index}]`;
  requireObject(step, field);
  requireKnownFields(step, field, stepProperties);
  const result = {
    label: requiredText(step.label, `${field}.label`, { max: LIMITS.label }),
    description: requiredText(step.description, `${field}.description`, { max: LIMITS.description }),
    icon: requiredIcon(step.icon, `${field}.icon`),
  };
  if (step.value !== undefined) {
    result.value = requiredNumber(step.value, `${field}.value`, { min: LIMITS.minValue, max: LIMITS.maxValue });
  }
  return result;
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const steps = requireList(value.steps, "steps", {
    min: LIMITS.minSteps,
    max: LIMITS.maxSteps,
    noun: "steps",
  }).map(validStep);

  requireDistinctText(steps.map((step) => step.label), "Step labels");
  requireAllOrNone(steps, "value", "steps[].value must be supplied for every step or for none");

  const hasValues = steps[0].value !== undefined;
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  if (unit !== undefined && !hasValues) {
    throw new TypeError("unit requires numeric values on every step");
  }

  if (hasValues) {
    const maxVal = Math.max(...steps.map((step) => step.value));
    const minVal = Math.min(...steps.map((step) => step.value));
    const minRatio = TIER.minWallH / TIER.maxWallH;
    if (minVal / maxVal < minRatio) {
      throw new TypeError(
        `steps values span too wide a ratio (${minVal} to ${maxVal}) for proportional cylinder walls; ` +
        `the smallest value must be at least ${Math.ceil(minRatio * 100)}% of the largest`,
      );
    }
  }

  return {
    ...presentationText(value),
    ...(unit !== undefined && { unit }),
    steps,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutAscendingCylinderTiers(parameters, measureText, localize);
  return {
    body: React.createElement(AscendingCylinderTiersBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
