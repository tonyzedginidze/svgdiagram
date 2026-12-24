import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, optionalUnit, presentationInstruction, presentationText, requireChoice, requireDistinctText,
  requireKnownFields, requireList, requireObject, requiredNumber, requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { MIN_SHARE, PeelBandBody, layoutPeelBand } from "./flow-band-alternating-peel-arrows.jsx";

export const id = "flow-band-alternating-peel-arrows";

const DIRECTIONS = Object.freeze(["up", "down"]);

const LIMITS = Object.freeze({
  streams: { min: 4, max: 8 },
  label: 28,
  sideLabel: 24,
  unit: 16,
  maxValue: 1e12,
});

const streamProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: {
    type: "number",
    exclusiveMinimum: 0,
    maximum: LIMITS.maxValue,
    description: "The supplied positive amount leaving the flow here, in the same unit as total, before display formatting.",
  },
  direction: { type: "string", enum: DIRECTIONS, description: "up for the class named by upLabel, down for the class named by downLabel." },
};

export const systemInstruction = `Show one quantity flowing left to right as a band whose width is its amount, with ${LIMITS.streams.min} to ${LIMITS.streams.max} streams peeling off it in order, each folded up or down out of the band as an arrow as wide as its amount, so the band narrows by exactly what leaves; whatever is left runs on to the end. Use for a cohort splitting into outcomes, a budget splitting into allocations, revenue splitting into costs and profit, energy or material splitting into useful output and losses, or a pipeline shedding items along the way.
Give sourceLabel, 1 to ${LIMITS.sideLabel} characters naming the whole that enters (such as Trial sign-ups or Annual budget), and total, the supplied amount it starts with. Give the streams in the order they leave the flow, each with a label of 1 to ${LIMITS.label} characters, its supplied value and its direction: up or down. The two directions are two supplied classes, named by upLabel and downLabel (1 to ${LIMITS.sideLabel} characters each, such as Converted and Lost, Invested and Spent, or Useful output and Losses); up arrows are drawn in the favorable tones and down arrows in the unfavorable ones, so put the class the request treats as gains, value kept or useful output up, and costs, losses or leakage down. Give at least one stream in each direction. Each stream's value must be at least ${Math.round(MIN_SHARE * 100)}% of total, and the values together must not exceed total. When they add up to less than total, give remainingLabel (1 to ${LIMITS.sideLabel} characters, such as Still in trial or Unallocated) naming the amount left, which is derived and drawn at the band's end; when they add up to exactly total, omit it. Give unit only when the request supplies a common unit (such as %, USD M or GWh).
Copy every supplied number exactly; never invent amounts, streams, directions or units, and never round them to make the totals agree.
${presentationInstruction("that names the flow and how it splits")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    sourceLabel: { type: "string", minLength: 1, maxLength: LIMITS.sideLabel, description: "Name of the whole that enters the flow." },
    total: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.maxValue, description: "The supplied amount the flow starts with, in the common unit." },
    unit: { type: "string", maxLength: LIMITS.unit, description: "The supplied common unit of total and the values. Omit when none is supplied." },
    upLabel: { type: "string", minLength: 1, maxLength: LIMITS.sideLabel, description: "Name of the class of streams that leave upward." },
    downLabel: { type: "string", minLength: 1, maxLength: LIMITS.sideLabel, description: "Name of the class of streams that leave downward." },
    remainingLabel: { type: "string", minLength: 1, maxLength: LIMITS.sideLabel, description: "Name of the derived amount left at the end, only when the values add up to less than total." },
    streams: {
      type: "array",
      minItems: LIMITS.streams.min,
      maxItems: LIMITS.streams.max,
      items: { type: "object", additionalProperties: false, properties: streamProperties, required: ["label", "value", "direction"] },
    },
  },
  required: ["sourceLabel", "total", "upLabel", "downLabel", "streams"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
};

function validStream(stream, index) {
  const field = `streams[${index}]`;
  requireObject(stream, field);
  requireKnownFields(stream, field, streamProperties);
  return {
    label: requiredText(stream.label, `${field}.label`, { max: LIMITS.label }),
    value: requiredNumber(stream.value, `${field}.value`, { min: Number.MIN_VALUE, max: LIMITS.maxValue }),
    direction: requireChoice(stream.direction, `${field}.direction`, DIRECTIONS),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const sourceLabel = requiredText(value.sourceLabel, "sourceLabel", { max: LIMITS.sideLabel });
  const total = requiredNumber(value.total, "total", { min: Number.MIN_VALUE, max: LIMITS.maxValue });
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  const upLabel = requiredText(value.upLabel, "upLabel", { max: LIMITS.sideLabel });
  const downLabel = requiredText(value.downLabel, "downLabel", { max: LIMITS.sideLabel });
  requireDistinctText([upLabel, downLabel], "upLabel and downLabel");
  const remainingLabel = optionalText(value.remainingLabel, "remainingLabel", { max: LIMITS.sideLabel });
  const streams = requireList(value.streams, "streams", { ...LIMITS.streams, noun: "streams" }).map(validStream);
  requireDistinctText([sourceLabel, ...streams.map((stream) => stream.label), ...(remainingLabel === undefined ? [] : [remainingLabel])], "sourceLabel, stream labels and remainingLabel");
  for (const direction of DIRECTIONS) {
    if (!streams.some((stream) => stream.direction === direction)) throw new TypeError(`streams must include at least one stream with direction ${direction}`);
  }
  streams.forEach((stream, index) => {
    if (stream.value < total * MIN_SHARE) throw new TypeError(`streams[${index}].value must be at least ${Math.round(MIN_SHARE * 100)}% of total (${total}) to be drawn to scale; received ${stream.value}`);
  });
  const remaining = sumAmounts([total, ...streams.map((stream) => -stream.value)]);
  if (remaining < 0) throw new TypeError(`stream values add up to more than total (${total}); they must not exceed it`);
  if (remaining > 0 && remainingLabel === undefined) throw new TypeError(`stream values leave ${remaining} of total; give remainingLabel naming the amount left`);
  if (remaining === 0 && remainingLabel !== undefined) throw new TypeError("stream values add up to exactly total, so nothing is left; omit remainingLabel");
  return {
    ...presentationText(value),
    sourceLabel,
    total,
    ...(unit !== undefined && { unit }),
    upLabel,
    downLabel,
    ...(remainingLabel !== undefined && { remainingLabel }),
    streams,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPeelBand(parameters, measureText, options, localize);
  return {
    body: React.createElement(PeelBandBody, { layout }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
