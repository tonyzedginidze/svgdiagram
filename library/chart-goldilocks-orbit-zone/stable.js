import React from "react";
import {
  englishLabels,
  NUMERIC_AXIS_SCHEMA, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredNumber, requiredText, validNumericAxis,
} from "svgdiagram-ai/kit";
import { GoldilocksBody, layoutGoldilocks, minimumPlanetRadius, planetRadii } from "./chart-goldilocks-orbit-zone.jsx";

export const id = "chart-goldilocks-orbit-zone";

const LIMITS = Object.freeze({ options: [3, 7], name: 18, label: 20, valueLabel: 24, prefix: 3, suffix: 12 });

export const systemInstruction = `Show options against a Goldilocks zone as a half solar system: a sun on the horizon, orbits at exact distances on one numeric scale, a shaded zone between a too-low and a too-high range, and one planet per option at the distance of its value, the planet's area showing a second amount. It suits prices against a target margin band, inventory cover against a healthy range, team sizes, cash runway, workloads or any measure that should be neither too low nor too high. Give xAxis with label (1–24 characters) naming the distance measure and an optional unit (1–12 characters) when the request states one. Give valueLabel (1–${LIMITS.valueLabel} characters) naming the amount planet area shows, with optional prefix (1–${LIMITS.prefix} characters, its currency marker) and suffix (1–${LIMITS.suffix} characters, its unit or magnitude) only when the request states them. Give zone with label (1–${LIMITS.label} characters, the name of the right range), start and end (numbers on the xAxis scale, start below end); values equal to a bound count as inside. Give belowLabel and aboveLabel (1–${LIMITS.label} characters each), naming what values below the zone and above it mean in the request's terms. Give three to seven options, each with a distinct name of 1–${LIMITS.name} characters, x (its value on the xAxis scale) and value (the positive planet-area amount, large enough relative to the largest to remain visible). Never invent, round or estimate numbers, bounds or units: every number comes from the request. ${presentationInstruction("that names what is being kept in range")}`;

const text = (max) => ({ type: "string", minLength: 1, maxLength: max });

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    xAxis: NUMERIC_AXIS_SCHEMA,
    valueLabel: text(LIMITS.valueLabel),
    prefix: text(LIMITS.prefix),
    suffix: text(LIMITS.suffix),
    zone: {
      type: "object",
      properties: { label: text(LIMITS.label), start: { type: "number" }, end: { type: "number" } },
      required: ["label", "start", "end"],
      additionalProperties: false,
    },
    belowLabel: text(LIMITS.label),
    aboveLabel: text(LIMITS.label),
    options: {
      type: "array",
      minItems: LIMITS.options[0],
      maxItems: LIMITS.options[1],
      items: {
        type: "object",
        properties: { name: text(LIMITS.name), x: { type: "number" }, value: { type: "number", exclusiveMinimum: 0 } },
        required: ["name", "x", "value"],
        additionalProperties: false,
      },
    },
  },
  required: ["xAxis", "valueLabel", "zone", "belowLabel", "aboveLabel", "options"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  const xAxis = validNumericAxis(value.xAxis, "xAxis");
  requireObject(value.zone, "zone");
  requireKnownFields(value.zone, "zone", responseSchema.properties.zone.properties);
  const zone = {
    label: requiredText(value.zone.label, "zone.label", { max: LIMITS.label }),
    start: requiredNumber(value.zone.start, "zone.start"),
    end: requiredNumber(value.zone.end, "zone.end"),
  };
  if (!(zone.start < zone.end)) throw new TypeError("zone.start must be below zone.end");
  requireList(value.options, "options", { min: LIMITS.options[0], max: LIMITS.options[1], noun: "options" });
  const items = value.options.map((option, index) => {
    const field = `options[${index}]`;
    requireObject(option, field);
    requireKnownFields(option, field, responseSchema.properties.options.items.properties);
    const amount = requiredNumber(option.value, `${field}.value`);
    if (amount <= 0) throw new TypeError(`${field}.value must be a finite number above zero`);
    return { name: requiredText(option.name, `${field}.name`, { max: LIMITS.name }), x: requiredNumber(option.x, `${field}.x`), value: amount };
  });
  requireDistinctText(items.map((option) => option.name), "Option names");
  const tooSmall = planetRadii(items.map((option) => option.value)).findIndex((radius) => radius < minimumPlanetRadius);
  if (tooSmall >= 0) throw new TypeError(`options[${tooSmall}].value is too small relative to the largest value to draw a visible planet`);
  const units = {};
  for (const key of ["prefix", "suffix"]) {
    const unit = optionalText(value[key], key, { max: LIMITS[key] });
    if (unit !== undefined) units[key] = unit;
  }
  return {
    ...presentationText(value),
    xAxis,
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    ...units,
    zone,
    belowLabel: requiredText(value.belowLabel, "belowLabel", { max: LIMITS.label }),
    aboveLabel: requiredText(value.aboveLabel, "aboveLabel", { max: LIMITS.label }),
    options: items,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions, label: localize = englishLabels }) {
  const layout = layoutGoldilocks(parameters, measureText, localize);
  return {
    body: React.createElement(GoldilocksBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
