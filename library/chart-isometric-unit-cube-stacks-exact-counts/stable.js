import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { LAYER_SIZE, UnitCubeStacksBody, layoutUnitCubeStacks } from "./chart-isometric-unit-cube-stacks-exact-counts.jsx";

export const id = "chart-isometric-unit-cube-stacks-exact-counts";
const LIMITS = Object.freeze({ bars: { min: 2, max: 6 }, label: 18, unit: 24, value: 100 });

export const systemInstruction =
  `Show two to six supplied whole-number counts of one kind of discrete item as blocks of unit cubes, one cube per item and ${LAYER_SIZE} per full layer, so every count is literally countable. ` +
  "Suits new hires by team, deals signed by channel, stores by region, open roles by department or incidents by service. " +
  `Give unit of 1–${LIMITS.unit} characters naming one counted item in the singular, such as signed customer or open role. ` +
  `Give bars in the supplied order, each with a label of 1–${LIMITS.label} characters naming the category and a value that is the exact supplied whole-number count from 0 to ${LIMITS.value}. ` +
  "Keep the supplied order and counts exactly; never sort without an explicit request, round, rescale, invent or estimate counts. " +
  presentationInstruction("that names what is counted");

const barProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "integer", minimum: 0, maximum: LIMITS.value },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    bars: {
      type: "array",
      minItems: LIMITS.bars.min,
      maxItems: LIMITS.bars.max,
      items: { type: "object", additionalProperties: false, properties: barProperties, required: ["label", "value"] },
    },
  },
  required: ["unit", "bars"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const unit = requiredText(value.unit, "unit", { max: LIMITS.unit });
  const bars = requireList(value.bars, "bars", { ...LIMITS.bars, noun: "counted categories" }).map((bar, index) => {
    const field = `bars[${index}]`;
    requireObject(bar, field);
    requireKnownFields(bar, field, barProperties);
    return {
      label: requiredText(bar.label, `${field}.label`, { max: LIMITS.label }),
      value: requiredNumber(bar.value, `${field}.value`, { min: 0, max: LIMITS.value, integer: true }),
    };
  });
  requireDistinctText(bars.map((bar) => bar.label), "bar labels");
  return { ...presentationText(value), unit, bars };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutUnitCubeStacks(parameters, measureText, options, localize);
  return {
    body: React.createElement(UnitCubeStacksBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
