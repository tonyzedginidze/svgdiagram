import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredIcon,
  requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { SpiralFanPetalsBody, layoutSpiralFanPetals } from "./chart-spiral-fan-petals.jsx";

export const id = "chart-spiral-fan-petals";

const LIMITS = Object.freeze({
  segments: [5, 8],
  title: 22,
  description: 76,
  unit: 10,
  minValueRatio: 0.08,
});

export const systemInstruction = `Show a quantitative breakdown of ${LIMITS.segments[0]}–${LIMITS.segments[1]} categories as a clockwise spiral fan of curved teardrop petals around a central hub icon, where each petal's area is proportional to its numeric value, flanked by balanced left and right detail cards. It suits cloud spend mixes, budget allocations, revenue breakdowns, and ranked category shares. hub holds the central icon (a Tabler icon such as tabler:cloud, tabler:trophy, or tabler:chart-pie). segments holds ${LIMITS.segments[0]}–${LIMITS.segments[1]} categories ordered from smallest to largest value (or in supplied order; the spiral renders in supplied order), each with title (up to ${LIMITS.title} characters), description (concise explanation on the paired side card, up to ${LIMITS.description} characters), icon (a Tabler icon drawn inside the petal lobe, such as tabler:activity, tabler:shield-lock, tabler:world, tabler:database, tabler:chart-bar, or tabler:server), and value (strictly positive number from the request; never invent numbers). Optional prefix and suffix format the displayed values (such as "$" and "K"). ${presentationInstruction("that names the quantitative breakdown")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const hubSchema = {
  type: "object",
  properties: {
    icon: textSchema(48),
  },
  required: ["icon"],
  additionalProperties: false,
};

const segmentSchema = {
  type: "object",
  properties: {
    title: textSchema(LIMITS.title),
    description: textSchema(LIMITS.description),
    icon: textSchema(48),
    value: { type: "number", exclusiveMinimum: 0 },
  },
  required: ["title", "description", "icon", "value"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: hubSchema,
    segments: { type: "array", items: segmentSchema, minItems: LIMITS.segments[0], maxItems: LIMITS.segments[1] },
    prefix: { type: "string", maxLength: LIMITS.unit },
    suffix: { type: "string", maxLength: LIMITS.unit },
  },
  required: ["hub", "segments"],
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

  requireObject(v.hub, "hub");
  requireKnownFields(v.hub, "hub", hubSchema.properties);
  const hub = {
    icon: requiredIcon(v.hub.icon, "hub.icon"),
  };

  requireList(v.segments, "segments", { min: LIMITS.segments[0], max: LIMITS.segments[1], noun: "fan segments" });
  const segments = v.segments.map((seg, index) => {
    const field = `segments[${index}]`;
    requireObject(seg, field);
    requireKnownFields(seg, field, segmentSchema.properties);
    return {
      title: requiredText(seg.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(seg.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(seg.icon, `${field}.icon`),
      value: requiredNumber(seg.value, `${field}.value`, { positive: true }),
    };
  });

  const maxVal = Math.max(...segments.map((s) => s.value));
  const minVal = Math.min(...segments.map((s) => s.value));
  if (minVal / maxVal < LIMITS.minValueRatio) {
    throw new TypeError(`Smallest segment value (${minVal}) is below ${(LIMITS.minValueRatio * 100).toFixed(0)}% of the largest (${maxVal}) and cannot be drawn as a distinct area-scaled petal`);
  }

  requireDistinctText(segments.map((s) => s.title), "segments.title");

  const prefix = optionalUnit(v.prefix, "prefix", { max: LIMITS.unit });
  const suffix = optionalUnit(v.suffix, "suffix", { max: LIMITS.unit });

  const out = {
    ...presentationText(v),
    hub,
    segments,
  };
  if (prefix !== undefined) out.prefix = prefix;
  if (suffix !== undefined) out.suffix = suffix;
  return out;
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions, label: localize = englishLabels }) {
  const layout = layoutSpiralFanPetals(parameters, measureText, renderOptions, localize);
  return {
    body: React.createElement(SpiralFanPetalsBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
