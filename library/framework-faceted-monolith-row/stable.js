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
import { FacetedMonolithRowBody, layoutFacetedMonolithRow } from "./framework-faceted-monolith-row.jsx";

export const id = "framework-faceted-monolith-row";

const LIMITS = Object.freeze({
  pillars: [3, 5],
  title: 24,
  description: 84,
  unit: 16,
});

export const systemInstruction = `Show a symmetric framework of 3 or 5 pillars as tall 3D folded prism monoliths arranged horizontally around a central peak, paired with flanking left/right cards and aligned lower detail cards. It suits strategic pillar frameworks, security architectures, core-and-wing operating models, and balanced capability sets.
pillars holds either 3 or 5 ordered pillars from left to right (with the central pillar as the focal anchor). Each pillar has title (heading on its detail card, up to ${LIMITS.title} characters), description (concise explanation, up to ${LIMITS.description} characters), and optional value (a positive number supplied only when the request gives a numeric measure for every pillar, which scales each monolith's height proportionally). Supply value on every pillar or on none. Optional unit names the unit of value (up to ${LIMITS.unit} characters) only when value is supplied. Pillar numbers (1..N) derive automatically; do not prefix titles with numbers. Never invent numbers, dates, or metrics. ${presentationInstruction("that names the framework or pillar model")}`;

const pillarSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    title: { type: "string", minLength: 1, maxLength: LIMITS.title },
    description: { type: "string", minLength: 1, maxLength: LIMITS.description },
    value: { type: "number", exclusiveMinimum: 0 },
  },
  required: ["title", "description"],
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", maxLength: LIMITS.unit },
    pillars: {
      type: "array",
      minItems: LIMITS.pillars[0],
      maxItems: LIMITS.pillars[1],
      items: pillarSchema,
    },
  },
  required: ["pillars"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const rawPillars = requireList(value.pillars, "pillars", {
    min: LIMITS.pillars[0],
    max: LIMITS.pillars[1],
    noun: "framework pillars",
  });
  if (rawPillars.length !== 3 && rawPillars.length !== 5) {
    throw new TypeError("pillars must contain either 3 or 5 symmetric items");
  }
  const pillars = rawPillars.map((p, index) => {
    const field = `pillars[${index}]`;
    requireObject(p, field);
    requireKnownFields(p, field, pillarSchema.properties);
    const out = {
      title: requiredText(p.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(p.description, `${field}.description`, { max: LIMITS.description }),
    };
    if (p.value !== undefined) {
      out.value = requiredNumber(p.value, `${field}.value`, { positive: true });
    }
    return out;
  });
  requireAllOrNone(pillars, "value", "pillars[].value must be supplied for every pillar or for none");
  const hasValues = pillars[0].value !== undefined;
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  if (unit !== undefined && !hasValues) {
    throw new TypeError("unit requires value on every pillar");
  }
  requireDistinctText(pillars.map((p) => p.title), "pillars.title");
  return {
    ...presentationText(value),
    ...(unit !== undefined ? { unit } : {}),
    pillars,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions, label: localize = englishLabels }) {
  const layout = layoutFacetedMonolithRow(parameters, measureText, renderOptions, localize);
  return {
    body: React.createElement(FacetedMonolithRowBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
