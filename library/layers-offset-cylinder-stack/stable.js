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
import { CAN, OffsetCylinderStackBody, layoutOffsetCylinderStack } from "./layers-offset-cylinder-stack.jsx";

export const id = "layers-offset-cylinder-stack";

const LIMITS = Object.freeze({
  minLayers: 3,
  maxLayers: 6,
  label: 28,
  description: 108,
  unit: 16,
  minValue: 0.0001,
  maxValue: 1e12,
});

const layerProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
  value: {
    type: "number",
    minimum: LIMITS.minValue,
    maximum: LIMITS.maxValue,
    description: "Optional positive quantity that scales each cylinder wall height proportionally on one common scale. Supply for every layer or for none.",
  },
};

export const systemInstruction =
  "Show three to six ordered layers or stages as an alternating left-right vertical stack of 3D cylindrical discs, " +
  "paired with alternating left and right callout cards. Each cylinder displays its two-digit index on the exposed top lid " +
  "and its icon on the curved wall. " +
  `Give ${LIMITS.minLayers} to ${LIMITS.maxLayers} layers in top-to-bottom stack order, each with a distinct label ` +
  `(1–${LIMITS.label} characters), a specific, informative description (1–${LIMITS.description} characters), and a supported icon. ` +
  "Optionally include a positive numeric value for every layer (all or none) and an optional short unit (such as ms, K USD, or hrs) " +
  "only when numeric values are supplied in the request; never invent numbers or units. " +
  "When values are supplied, each cylinder's wall height scales proportionally to its value. " +
  "Preserve the supplied layer order and wording. " +
  "Icons: use a fitting Tabler icon such as tabler:world, tabler:shield-lock, tabler:cpu, tabler:database, tabler:cloud or tabler:layers-subtract, " +
  "or a supported thesvg-color logo (-light variant when available) for a named product, company or technology. " +
  presentationInstruction("that names the layered stack or breakdown");

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {
      type: "string",
      maxLength: LIMITS.unit,
      description: "Optional unit displayed after each numeric layer value (only when layers carry numeric values).",
    },
    layers: {
      type: "array",
      minItems: LIMITS.minLayers,
      maxItems: LIMITS.maxLayers,
      items: {
        type: "object",
        additionalProperties: false,
        properties: layerProperties,
        required: ["label", "description", "icon"],
      },
    },
  },
  required: ["layers"],
};

export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Accent", optional: true },
};

function validLayer(layer, index) {
  const field = `layers[${index}]`;
  requireObject(layer, field);
  requireKnownFields(layer, field, layerProperties);
  const result = {
    label: requiredText(layer.label, `${field}.label`, { max: LIMITS.label }),
    description: requiredText(layer.description, `${field}.description`, { max: LIMITS.description }),
    icon: requiredIcon(layer.icon, `${field}.icon`),
  };
  if (layer.value !== undefined) {
    result.value = requiredNumber(layer.value, `${field}.value`, { min: LIMITS.minValue, max: LIMITS.maxValue });
  }
  return result;
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const layers = requireList(value.layers, "layers", {
    min: LIMITS.minLayers,
    max: LIMITS.maxLayers,
    noun: "layers",
  }).map(validLayer);

  requireDistinctText(layers.map((layer) => layer.label), "Layer labels");
  requireAllOrNone(layers, "value", "layers[].value must be supplied for every layer or for none");

  const hasValues = layers[0].value !== undefined;
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  if (unit !== undefined && !hasValues) {
    throw new TypeError("unit requires numeric values on every layer");
  }

  if (hasValues) {
    const maxVal = Math.max(...layers.map((layer) => layer.value));
    const minVal = Math.min(...layers.map((layer) => layer.value));
    const minRatio = CAN.minWallH / CAN.maxWallH;
    if (minVal / maxVal < minRatio) {
      throw new TypeError(
        `layers values span too wide a ratio (${minVal} to ${maxVal}) for proportional cylinder walls; ` +
        `the smallest value must be at least ${Math.ceil(minRatio * 100)}% of the largest`,
      );
    }
  }

  return {
    ...presentationText(value),
    ...(unit !== undefined && { unit }),
    layers,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutOffsetCylinderStack(parameters, measureText, localize);
  return {
    body: React.createElement(OffsetCylinderStackBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
