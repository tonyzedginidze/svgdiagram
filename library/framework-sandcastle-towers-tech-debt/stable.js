import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { SandcastleBody, layoutSandcastle } from "./framework-sandcastle-towers-tech-debt.jsx";

export const id = "framework-sandcastle-towers-tech-debt";

const LIMITS = Object.freeze({ components: { min: 3, max: 6 }, label: 22, valueLabel: 24, referenceLabel: 20 });

export const systemInstruction = `Show ${LIMITS.components.min} to ${LIMITS.components.max} parts as sand towers of one sandcastle on a beach: each tower stands as tall as its supplied percentage of its intact height, what it has lost lies slumped around its base, and towers below a supplied threshold have collapsed tops under a tide-mark line. Use for the health of parts built on a weak foundation: technical debt per system, eroding product quality per area, decaying test coverage per module, maintenance backlog per facility.
Give valueLabel, 1 to ${LIMITS.valueLabel} characters naming what the percentages measure (such as Code health or Test coverage).
Give referenceLine, the threshold: value, a whole-number percentage from 1 to 99 taken from the request, and label, 1 to ${LIMITS.referenceLabel} characters naming it (such as Rebuild line or Minimum healthy).
Give the components in the request's order, each with a label of 1 to ${LIMITS.label} characters naming the part specifically, and standingPercent, a whole number from 0 to 100 where 100 means fully intact. Take every percentage only from the request; never invent numbers. Placement shows list order only.
${presentationInstruction("that names what is eroding")}`;

const componentProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  standingPercent: { type: "integer", minimum: 0, maximum: 100, description: "Percentage of the part's intact state still standing, such as 62 for 62%; 100 means intact." },
};
const referenceProperties = {
  value: { type: "integer", minimum: 1, maximum: 99, description: "Threshold percentage on the same scale, such as 40 for 40%." },
  label: { type: "string", minLength: 1, maxLength: LIMITS.referenceLabel },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    referenceLine: { type: "object", additionalProperties: false, properties: referenceProperties, required: ["value", "label"] },
    components: {
      type: "array", minItems: LIMITS.components.min, maxItems: LIMITS.components.max,
      items: { type: "object", additionalProperties: false, properties: componentProperties, required: ["label", "standingPercent"] },
    },
  },
  required: ["valueLabel", "referenceLine", "components"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
};

function validComponent(component, index) {
  const path = `components[${index}]`;
  requireObject(component, path);
  requireKnownFields(component, path, componentProperties);
  return {
    label: requiredText(component.label, `${path}.label`, { max: LIMITS.label }),
    standingPercent: requiredNumber(component.standingPercent, `${path}.standingPercent`, { min: 0, max: 100, integer: true }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireObject(value.referenceLine, "referenceLine");
  requireKnownFields(value.referenceLine, "referenceLine", referenceProperties);
  const components = requireList(value.components, "components", { ...LIMITS.components, noun: "components" }).map(validComponent);
  requireDistinctText(components.map((component) => component.label), "component labels");
  return {
    ...presentationText(value),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    referenceLine: {
      value: requiredNumber(value.referenceLine.value, "referenceLine.value", { min: 1, max: 99, integer: true }),
      label: requiredText(value.referenceLine.label, "referenceLine.label", { max: LIMITS.referenceLabel }),
    },
    components,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSandcastle(parameters, measureText, options, localize);
  return { body: React.createElement(SandcastleBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
