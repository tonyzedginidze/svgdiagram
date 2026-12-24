import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalText,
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
import { HairpinArcBarsBody, layoutHairpinArcBars } from "./chart-hairpin-arc-bars.jsx";

export const id = "chart-hairpin-arc-bars";

const LIMITS = Object.freeze({
  bars: [4, 6],
  label: 24,
  description: 76,
  unit: 12,
});

export const systemInstruction = `Show ${LIMITS.bars[0]}–${LIMITS.bars[1]} nonnegative quantitative categories as a hairpin radial-arc bar chart: concentric 180° semicircular conduits route bottom category labels up to a shared vertical zero-baseline where exact-scale horizontal bars extend rightward with value labels, optionally paired with a right-side detail breakdown. It suits adoption rates, completion metrics, channel comparisons, and survey shares.
bars holds ${LIMITS.bars[0]}–${LIMITS.bars[1]} distinct categories in supplied order (top/outermost bar first to bottom/innermost bar last). Each bar has label (short 1–3 word category name, up to ${LIMITS.label} characters), value (nonnegative finite number supplied by the request; for percentages use percentage points such as 88 for 88%, never 0.88), and optional description (concise explanation up to ${LIMITS.description} characters; supply description on every bar or on none).
Optional unit (up to ${LIMITS.unit} characters, such as "%", "ms", or "seats") names the common unit of value. Never invent numbers, units, or notes. ${presentationInstruction("that names the metric comparison")}`;

const barSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    label: { type: "string", minLength: 1, maxLength: LIMITS.label },
    value: { type: "number", minimum: 0 },
    description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  },
  required: ["label", "value"],
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", maxLength: LIMITS.unit },
    bars: {
      type: "array",
      minItems: LIMITS.bars[0],
      maxItems: LIMITS.bars[1],
      items: barSchema,
    },
  },
  required: ["bars"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  const rawBars = requireList(value.bars, "bars", {
    min: LIMITS.bars[0],
    max: LIMITS.bars[1],
    noun: "chart bars",
  });
  const bars = rawBars.map((b, index) => {
    const field = `bars[${index}]`;
    requireObject(b, field);
    requireKnownFields(b, field, barSchema.properties);
    const description = optionalText(b.description, `${field}.description`, { max: LIMITS.description });
    return {
      label: requiredText(b.label, `${field}.label`, { max: LIMITS.label }),
      value: requiredNumber(b.value, `${field}.value`, { min: 0 }),
      ...(description !== undefined ? { description } : {}),
    };
  });
  requireDistinctText(bars.map((b) => b.label), "bars.label");
  requireAllOrNone(bars, "description", "bars[].description must be supplied for every bar or for none");
  return {
    ...presentationText(value),
    ...(unit !== undefined ? { unit } : {}),
    bars,
  };
}

export function render({ title, subtext, unit, bars }, { measureText, options: renderOptions, label: localize = englishLabels }) {
  const layout = layoutHairpinArcBars({ unit, bars }, measureText, renderOptions, localize);
  return {
    body: React.createElement(HairpinArcBarsBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
