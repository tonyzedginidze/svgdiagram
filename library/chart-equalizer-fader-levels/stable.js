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
import { FaderLevelsBody, layoutFaderLevels } from "./chart-equalizer-fader-levels.jsx";

export const id = "chart-equalizer-fader-levels";

const LIMITS = Object.freeze({
  minBars: 3,
  maxBars: 7,
  label: 24,
  keyLabel: 24,
  unit: 12,
  maxValue: 1e12,
});

const barProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: {
    type: "number",
    minimum: 0,
    maximum: LIMITS.maxValue,
    description: "The supplied current level in the common unit, before display formatting; for percentages use percentage points, such as 40 for 40%.",
  },
  before: {
    type: "number",
    minimum: 0,
    maximum: LIMITS.maxValue,
    description: "The supplied previous or reference level in the same unit. Supply for every bar or for none.",
  },
};

export const systemInstruction =
  `Show ${LIMITS.minBars}–${LIMITS.maxBars} independent nonnegative levels on one shared zero-based scale as a mixing-desk fader bank: ` +
  "one console faceplate with a recessed slot track per bar, a fader cap at each exact level, the value above and the label below each track. " +
  "It suits budget per channel, investment per product theme, staffing per team, capacity per region, or priority settings being dialed up or down. " +
  `bars holds the tracks in supplied order, each with a distinct label (1–${LIMITS.label} characters), value (the supplied nonnegative number; ` +
  "for percentages use percentage points such as 40 for 40%, never 0.4), and optional before (the supplied previous or reference level in the same unit, " +
  "drawn as a pointer beside the track with an arrow to the new level; supply before on every bar or on none). " +
  `When before is supplied, valueLabel and beforeLabel (each 1–${LIMITS.keyLabel} characters) name the current and previous levels in the request's terms, such as Q4 budget and Q3 budget; omit both otherwise. ` +
  `Optional unit (up to ${LIMITS.unit} characters, such as %, K USD, or FTE) names the common unit of every value. ` +
  "Copy every number and unit as supplied; never invent, rescale, round, or convert numbers, units, or previous levels. " +
  presentationInstruction("that names what the levels set");

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", maxLength: LIMITS.unit, description: "The supplied common unit of every value. Omit when the request provides none." },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.keyLabel, description: "Name of the current levels, required when before is supplied." },
    beforeLabel: { type: "string", minLength: 1, maxLength: LIMITS.keyLabel, description: "Name of the previous levels, required when before is supplied." },
    bars: {
      type: "array",
      minItems: LIMITS.minBars,
      maxItems: LIMITS.maxBars,
      items: {
        type: "object",
        additionalProperties: false,
        properties: barProperties,
        required: ["label", "value"],
      },
    },
  },
  required: ["bars"],
};

export const options = {
  colors: DESIGN_STYLE_OPTIONS.colors,
  palette: DESIGN_STYLE_OPTIONS.palette,
  accent: { type: "color", label: "Accent", optional: true },
};

function validBar(bar, index) {
  const field = `bars[${index}]`;
  requireObject(bar, field);
  requireKnownFields(bar, field, barProperties);
  return {
    label: requiredText(bar.label, `${field}.label`, { max: LIMITS.label }),
    value: requiredNumber(bar.value, `${field}.value`, { min: 0, max: LIMITS.maxValue }),
    ...(bar.before !== undefined && { before: requiredNumber(bar.before, `${field}.before`, { min: 0, max: LIMITS.maxValue }) }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const bars = requireList(value.bars, "bars", { min: LIMITS.minBars, max: LIMITS.maxBars, noun: "fader bars" }).map(validBar);
  requireDistinctText(bars.map((bar) => bar.label), "bars[].label");
  requireAllOrNone(bars, "before", "bars[].before must be supplied for every bar or for none");
  const hasBefore = bars[0].before !== undefined;
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  const valueLabel = optionalText(value.valueLabel, "valueLabel", { max: LIMITS.keyLabel });
  const beforeLabel = optionalText(value.beforeLabel, "beforeLabel", { max: LIMITS.keyLabel });
  if (hasBefore && (valueLabel === undefined || beforeLabel === undefined)) {
    throw new TypeError("valueLabel and beforeLabel are required when bars[].before is supplied");
  }
  if (!hasBefore && (valueLabel !== undefined || beforeLabel !== undefined)) {
    throw new TypeError("valueLabel and beforeLabel name the previous-level key; supply them only with bars[].before");
  }
  if (bars.every((bar) => bar.value === 0 && !bar.before)) {
    throw new TypeError("At least one value or before must be positive to set the scale");
  }
  return {
    ...presentationText(value),
    ...(unit !== undefined && { unit }),
    ...(hasBefore && { valueLabel, beforeLabel }),
    bars,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutFaderLevels(parameters, measureText, localize);
  return {
    body: React.createElement(FaderLevelsBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
