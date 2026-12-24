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
import { Nested3DShellsBody, layoutNested3DShells } from "./pyramid-nested-3d-shells.jsx";

export const id = "pyramid-nested-3d-shells";

const LIMITS = Object.freeze({
  levels: [3, 5],
  label: 14,
  title: 24,
  description: 88,
  unit: 16,
});

export const systemInstruction = `Show a hierarchical model of ${LIMITS.levels[0]}–${LIMITS.levels[1]} nested layers as 3D chevron-arch shells receding diagonally into a final solid triangular pyramid apex, flanked by aligned detail cards. It suits maturity hierarchies, customer value stacks, strategic focus models, and layered architectures.
levels holds ${LIMITS.levels[0]}–${LIMITS.levels[1]} ordered levels from the outermost enclosing shell (1) inward to the core apex (${LIMITS.levels[1]}). Each level has label (short 1–2 word caption drawn along the sloped shell flank, up to ${LIMITS.label} characters), title (full level heading on its detail card, up to ${LIMITS.title} characters), description (concise explanation on the detail card, up to ${LIMITS.description} characters), and optional value (a positive number supplied only when the request gives a numeric figure for every level). Supply value on every level or on none. Optional unit names the unit of value (up to ${LIMITS.unit} characters) only when value is supplied. Level numbers (01, 02, ...) derive automatically; do not prefix labels or titles with numbers. Never invent numbers, dates, or metrics. ${presentationInstruction("that names the hierarchy or model")}`;

const levelSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    label: { type: "string", minLength: 1, maxLength: LIMITS.label },
    title: { type: "string", minLength: 1, maxLength: LIMITS.title },
    description: { type: "string", minLength: 1, maxLength: LIMITS.description },
    value: { type: "number", exclusiveMinimum: 0 },
  },
  required: ["label", "title", "description"],
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", maxLength: LIMITS.unit },
    levels: {
      type: "array",
      minItems: LIMITS.levels[0],
      maxItems: LIMITS.levels[1],
      items: levelSchema,
    },
  },
  required: ["levels"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const rawLevels = requireList(value.levels, "levels", {
    min: LIMITS.levels[0],
    max: LIMITS.levels[1],
    noun: "nested pyramid levels",
  });
  const levels = rawLevels.map((lvl, index) => {
    const field = `levels[${index}]`;
    requireObject(lvl, field);
    requireKnownFields(lvl, field, levelSchema.properties);
    const out = {
      label: requiredText(lvl.label, `${field}.label`, { max: LIMITS.label }),
      title: requiredText(lvl.title, `${field}.title`, { max: LIMITS.title }),
      description: requiredText(lvl.description, `${field}.description`, { max: LIMITS.description }),
    };
    if (lvl.value !== undefined) {
      out.value = requiredNumber(lvl.value, `${field}.value`, { positive: true });
    }
    return out;
  });
  requireAllOrNone(levels, "value", "levels[].value must be supplied for every level or for none");
  const hasValues = levels[0].value !== undefined;
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  if (unit !== undefined && !hasValues) {
    throw new TypeError("unit requires value on every level");
  }
  requireDistinctText(levels.map((lvl) => lvl.title), "levels.title");
  return {
    ...presentationText(value),
    ...(unit !== undefined ? { unit } : {}),
    levels,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions, label: localize = englishLabels }) {
  const layout = layoutNested3DShells(parameters, measureText, renderOptions, localize);
  return {
    body: React.createElement(Nested3DShellsBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
