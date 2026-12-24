import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalText,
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
import {
  FoldedMountainGrowthArrowBody,
  layoutFoldedMountainGrowthArrow,
} from "./chart-folded-mountain-growth-arrow.jsx";

export const id = "chart-folded-mountain-growth-arrow";

const LIMITS = Object.freeze({
  bars: [4, 6],
  label: 20,
  unit: 16,
  targetLabel: 22,
  noteTitle: 28,
  noteDescription: 150,
});

export const systemInstruction = `Show a quantitative growth progression of ${LIMITS.bars[0]}–${LIMITS.bars[1]} positive observations as a continuous 3D accordion-folded mountain ribbon on a shared zero baseline, with an optional explicitly labeled target/forecast growth arrow scaled to the same axis and an optional upper-left insight note card. It suits revenue trajectories, user growth, output scaling, and multi-year KPI progressions.
bars holds ${LIMITS.bars[0]}–${LIMITS.bars[1]} ordered observations from left to right. Each bar has label (short period or stage name, up to ${LIMITS.label} characters), value (positive number plotted strictly to scale from zero), and icon (a fitting Tabler icon such as tabler:search, tabler:clock, tabler:database, tabler:target, or tabler:settings).
Optional unit names the common unit of value and target (up to ${LIMITS.unit} characters).
Optional target (positive number on the same scale) and targetLabel (up to ${LIMITS.targetLabel} characters, such as "FY26 Target" or "2027 Forecast") are supplied together only when the request provides an explicit target or forecast; never invent one.
Optional note holds { title (up to ${LIMITS.noteTitle} characters), description (up to ${LIMITS.noteDescription} characters) } for a concise takeaway card in the upper-left bay. Never invent numbers, targets, or units. ${presentationInstruction("that names the growth chart or trajectory")}`;

const barSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    label: { type: "string", minLength: 1, maxLength: LIMITS.label },
    value: { type: "number", exclusiveMinimum: 0 },
    icon: { type: "string", minLength: 1, maxLength: 64 },
  },
  required: ["label", "value", "icon"],
};

const noteSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    title: { type: "string", minLength: 1, maxLength: LIMITS.noteTitle },
    description: { type: "string", minLength: 1, maxLength: LIMITS.noteDescription },
  },
  required: ["title", "description"],
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", maxLength: LIMITS.unit },
    target: { type: "number", exclusiveMinimum: 0 },
    targetLabel: { type: "string", minLength: 1, maxLength: LIMITS.targetLabel },
    note: noteSchema,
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

  const rawBars = requireList(value.bars, "bars", {
    min: LIMITS.bars[0],
    max: LIMITS.bars[1],
    noun: "growth chart bars",
  });
  const bars = rawBars.map((bar, index) => {
    const field = `bars[${index}]`;
    requireObject(bar, field);
    requireKnownFields(bar, field, barSchema.properties);
    return {
      label: requiredText(bar.label, `${field}.label`, { max: LIMITS.label }),
      value: requiredNumber(bar.value, `${field}.value`, { positive: true }),
      icon: requiredIcon(bar.icon, `${field}.icon`),
    };
  });
  requireDistinctText(bars.map((b) => b.label), "bars.label");

  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });

  const hasTarget = value.target !== undefined;
  const hasTargetLabel = value.targetLabel !== undefined;
  if (hasTarget !== hasTargetLabel) {
    throw new TypeError("target and targetLabel must be supplied together or both omitted");
  }
  const target = hasTarget ? requiredNumber(value.target, "target", { positive: true }) : undefined;
  const targetLabel = hasTargetLabel
    ? optionalText(value.targetLabel, "targetLabel", { max: LIMITS.targetLabel })
    : undefined;

  let note;
  if (value.note !== undefined) {
    requireObject(value.note, "note");
    requireKnownFields(value.note, "note", noteSchema.properties);
    note = {
      title: requiredText(value.note.title, "note.title", { max: LIMITS.noteTitle }),
      description: requiredText(value.note.description, "note.description", { max: LIMITS.noteDescription }),
    };
  }

  return {
    ...presentationText(value),
    ...(unit !== undefined ? { unit } : {}),
    ...(target !== undefined ? { target, targetLabel } : {}),
    ...(note !== undefined ? { note } : {}),
    bars,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions, label: localize = englishLabels }) {
  const layout = layoutFoldedMountainGrowthArrow(parameters, measureText, renderOptions, localize);
  return {
    body: React.createElement(FoldedMountainGrowthArrowBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
