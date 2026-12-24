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
  requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { ConcentricRainbowArcBody, layoutConcentricRainbowArc } from "./layers-concentric-rainbow-arc.jsx";

export const id = "layers-concentric-rainbow-arc";

const LIMITS = Object.freeze({
  layers: [3, 5],
  label: 14,
  title: 26,
  description: 84,
  unit: 12,
});

export const systemInstruction = `Show ${LIMITS.layers[0]}–${LIMITS.layers[1]} nested concentric layers as semicircular arch bands rising from a shared baseline, framed by an outer structural rail with color-coded markers linked to detail cards. It suits concentric market tiers (core to total addressable), defense-in-depth architectures, rings of influence, and nested capability scopes. layers holds ${LIMITS.layers[0]}–${LIMITS.layers[1]} layers ordered from innermost core (index 0) to outermost ring. Each layer has label (short 1–2 word crown label inside the arch, up to ${LIMITS.label} characters), title (card heading, up to ${LIMITS.title} characters), description (concise explanation on the card, up to ${LIMITS.description} characters), and optional value (positive number supplied for every layer or for none; when supplied, each band's area scales strictly proportionally to its value). Supply optional unit (such as "$M" or "%") only when values are supplied from the request; never invent numbers. ${presentationInstruction("that names the concentric model")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const layerSchema = {
  type: "object",
  properties: {
    label: textSchema(LIMITS.label),
    title: textSchema(LIMITS.title),
    description: textSchema(LIMITS.description),
    value: { type: "number", exclusiveMinimum: 0 },
  },
  required: ["label", "title", "description"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: textSchema(LIMITS.unit),
    layers: { type: "array", items: layerSchema, minItems: LIMITS.layers[0], maxItems: LIMITS.layers[1] },
  },
  required: ["layers"],
  additionalProperties: false,
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(v) {
  requireObject(v, "parameters");
  requireKnownFields(v, "parameters", responseSchema.properties);
  requireList(v.layers, "layers", { min: LIMITS.layers[0], max: LIMITS.layers[1], noun: "concentric layers" });
  const layers = v.layers.map((layer, index) => {
    const field = `layers[${index}]`;
    requireObject(layer, field);
    requireKnownFields(layer, field, layerSchema.properties);
    const out = {
      label: requiredText(layer.label, `${field}.label`, { max: LIMITS.label }),
      title: requiredText(layer.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(layer.description, `${field}.description`, { max: LIMITS.description }),
    };
    if (layer.value !== undefined) {
      out.value = requiredNumber(layer.value, `${field}.value`, { positive: true });
    }
    return out;
  });
  requireDistinctText(layers.map((layer) => layer.title), "layers.title");
  requireAllOrNone(layers, "value", "layers[].value must be supplied for every layer or for none");
  const hasValues = layers[0].value !== undefined;
  const unit = optionalUnit(v.unit, "unit", { max: LIMITS.unit });
  if (unit !== undefined && !hasValues) {
    throw new TypeError("unit requires numeric values on every layer");
  }
  return {
    ...presentationText(v),
    ...(unit !== undefined ? { unit } : {}),
    layers,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions, label: localize = englishLabels }) {
  const layout = layoutConcentricRainbowArc(parameters, measureText, renderOptions, localize);
  return {
    body: React.createElement(ConcentricRainbowArcBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
