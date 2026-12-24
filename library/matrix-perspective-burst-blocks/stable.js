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
import { PerspectiveBurstBlocksBody, layoutPerspectiveBurstBlocks } from "./matrix-perspective-burst-blocks.jsx";

export const id = "matrix-perspective-burst-blocks";

const LIMITS = Object.freeze({
  quadrants: 4,
  title: 24,
  description: 84,
  unit: 10,
  minValueRatio: 0.2,
});

export const systemInstruction = `Show a four-quadrant strategic matrix or allocation model as four 1-point perspective 3D frustum blocks bursting diagonally outward from a central four-part chevron hub, flanked by four corner detail cards. It suits investment allocations, strategic priorities, capability portfolios, and balanced four-part frameworks. quadrants holds exactly ${LIMITS.quadrants} entries ordered top-left, top-right, bottom-left, bottom-right. Each quadrant has title (up to ${LIMITS.title} characters), description (concise explanation on the paired corner card, up to ${LIMITS.description} characters), icon (a Tabler icon drawn on the block's lit front face, such as tabler:cpu, tabler:sparkles, tabler:shield-lock, or tabler:plug-connected), and optional numeric value (positive; supply value on all 4 quadrants or on none, and never invent numbers not in the request). Optional prefix and suffix format supplied values (such as "$" and "M"). ${presentationInstruction("that names the four-quadrant matrix")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const quadrantSchema = {
  type: "object",
  properties: {
    title: textSchema(LIMITS.title),
    description: textSchema(LIMITS.description),
    icon: textSchema(48),
    value: { type: "number", exclusiveMinimum: 0 },
  },
  required: ["title", "description", "icon"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    quadrants: { type: "array", items: quadrantSchema, minItems: LIMITS.quadrants, maxItems: LIMITS.quadrants },
    prefix: { type: "string", maxLength: LIMITS.unit },
    suffix: { type: "string", maxLength: LIMITS.unit },
  },
  required: ["quadrants"],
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
  requireList(v.quadrants, "quadrants", { min: LIMITS.quadrants, max: LIMITS.quadrants, noun: "matrix quadrants" });

  const quadrants = v.quadrants.map((q, index) => {
    const field = `quadrants[${index}]`;
    requireObject(q, field);
    requireKnownFields(q, field, quadrantSchema.properties);
    const out = {
      title: requiredText(q.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(q.description, `${field}.description`, { max: LIMITS.description }),
      icon: requiredIcon(q.icon, `${field}.icon`),
    };
    if (q.value !== undefined) {
      out.value = requiredNumber(q.value, `${field}.value`, { positive: true });
    }
    return out;
  });

  requireAllOrNone(quadrants, "value", "quadrants[].value must be supplied for every quadrant or for none");
  const hasValues = quadrants[0].value !== undefined;
  if (hasValues) {
    const maxVal = Math.max(...quadrants.map((q) => q.value));
    const minVal = Math.min(...quadrants.map((q) => q.value));
    if (minVal / maxVal < LIMITS.minValueRatio) {
      throw new TypeError(`Smallest quadrant value (${minVal}) is below ${(LIMITS.minValueRatio * 100).toFixed(0)}% of the largest (${maxVal}) and cannot be drawn as a distinct perspective block`);
    }
  }

  requireDistinctText(quadrants.map((q) => q.title), "quadrants.title");

  const prefix = optionalUnit(v.prefix, "prefix", { max: LIMITS.unit });
  const suffix = optionalUnit(v.suffix, "suffix", { max: LIMITS.unit });
  if ((prefix !== undefined || suffix !== undefined) && !hasValues) {
    throw new TypeError("prefix and suffix require quadrants[].value to be supplied");
  }

  const out = {
    ...presentationText(v),
    quadrants,
  };
  if (prefix !== undefined) out.prefix = prefix;
  if (suffix !== undefined) out.suffix = suffix;
  return out;
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions, label: localize = englishLabels }) {
  const layout = layoutPerspectiveBurstBlocks(parameters, measureText, renderOptions, localize);
  return {
    body: React.createElement(PerspectiveBurstBlocksBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
