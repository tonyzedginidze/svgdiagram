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
import { AscendingFoldedRibbonBody, layoutAscendingFoldedRibbon } from "./chart-ascending-folded-ribbon.jsx";

export const id = "chart-ascending-folded-ribbon";

const LIMITS = Object.freeze({
  stages: [4, 6],
  label: 22,
  noteTitle: 26,
  noteDescription: 112,
  unit: 10,
  minValueRatio: 0.08,
});

export const systemInstruction = `Show an ascending growth trajectory of ${LIMITS.stages[0]}–${LIMITS.stages[1]} numeric milestones as a continuous accordion-folded origami ribbon climbing left-to-right from the first supplied milestone to the last, with an executive summary card in the upper-left. It suits multi-year revenue growth, customer adoption trajectories, capacity expansion, and milestone KPI progressions. note holds the upper-left executive summary with title (up to ${LIMITS.noteTitle} characters) and description (up to ${LIMITS.noteDescription} characters). stages holds ${LIMITS.stages[0]}–${LIMITS.stages[1]} ordered milestones from left to right with non-decreasing supplied values, each with label (short baseline caption, up to ${LIMITS.label} characters), value (strictly positive number from the request; peak height from the baseline is proportional to value; never invent numbers), and icon (a Tabler icon shown above the peak crest, such as tabler:seedling, tabler:rocket, tabler:database, tabler:target-arrow, or tabler:settings). Optional prefix and suffix format the displayed values (such as "$" and "M"). ${presentationInstruction("that names the growth trajectory")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const noteSchema = {
  type: "object",
  properties: {
    title: textSchema(LIMITS.noteTitle),
    description: textSchema(LIMITS.noteDescription),
  },
  required: ["title", "description"],
  additionalProperties: false,
};

const stageSchema = {
  type: "object",
  properties: {
    label: textSchema(LIMITS.label),
    value: { type: "number", exclusiveMinimum: 0 },
    icon: textSchema(48),
  },
  required: ["label", "value", "icon"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    note: noteSchema,
    stages: { type: "array", items: stageSchema, minItems: LIMITS.stages[0], maxItems: LIMITS.stages[1] },
    prefix: { type: "string", maxLength: LIMITS.unit },
    suffix: { type: "string", maxLength: LIMITS.unit },
  },
  required: ["note", "stages"],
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

  requireObject(v.note, "note");
  requireKnownFields(v.note, "note", noteSchema.properties);
  const note = {
    title: requiredText(v.note.title, "note.title", { max: LIMITS.noteTitle }),
    description: requiredText(v.note.description, "note.description", { max: LIMITS.noteDescription }),
  };

  requireList(v.stages, "stages", { min: LIMITS.stages[0], max: LIMITS.stages[1], noun: "growth stages" });
  const stages = v.stages.map((stage, index) => {
    const field = `stages[${index}]`;
    requireObject(stage, field);
    requireKnownFields(stage, field, stageSchema.properties);
    return {
      label: requiredText(stage.label, `${field}.label`, { max: LIMITS.label }),
      value: requiredNumber(stage.value, `${field}.value`, { positive: true }),
      icon: requiredIcon(stage.icon, `${field}.icon`),
    };
  });

  if (stages.some((stage, index) => index > 0 && stage.value < stages[index - 1].value)) {
    throw new TypeError("stages[].value must be non-decreasing in the supplied order");
  }

  const maxVal = Math.max(...stages.map((s) => s.value));
  const minVal = Math.min(...stages.map((s) => s.value));
  if (minVal / maxVal < LIMITS.minValueRatio) {
    throw new TypeError(`Smallest stage value (${minVal}) is below ${(LIMITS.minValueRatio * 100).toFixed(0)}% of the largest (${maxVal}) and cannot be drawn as a distinct folded peak`);
  }

  requireDistinctText(stages.map((s) => s.label), "stages.label");

  const prefix = optionalUnit(v.prefix, "prefix", { max: LIMITS.unit });
  const suffix = optionalUnit(v.suffix, "suffix", { max: LIMITS.unit });

  const out = {
    ...presentationText(v),
    note,
    stages,
  };
  if (prefix !== undefined) out.prefix = prefix;
  if (suffix !== undefined) out.suffix = suffix;
  return out;
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions, label: localize = englishLabels }) {
  const layout = layoutAscendingFoldedRibbon(parameters, measureText, renderOptions, localize);
  return {
    body: React.createElement(AscendingFoldedRibbonBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
