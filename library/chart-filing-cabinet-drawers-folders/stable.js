import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { FilingCabinetBody, layoutFilingCabinet } from "./chart-filing-cabinet-drawers-folders.jsx";

export const id = "chart-filing-cabinet-drawers-folders";

const LIMITS = Object.freeze({ min: 3, max: 5, label: 24, unit: 24, count: 1e9, folders: 12 });

export const systemInstruction = `Show a filing cabinet: one drawer per category, top first, each holding one hanging folder per unit of its supplied count and pulled out exactly as far as its folders reach, so fuller drawers stick out further and empty drawers stay shut. Use for backlogs or piles of open work by category: unanswered requests by team, open audit findings by area, pending documents by type, unfiled claims by status.
Give drawers, ${LIMITS.min} to ${LIMITS.max} from the top drawer down, each with label (1 to ${LIMITS.label} characters) and value, the supplied whole count (zero or more); unit, the plural noun for what is counted (1 to ${LIMITS.unit} characters, such as contracts); and markValue, how many units one folder stands for, chosen so every value divides by it and no drawer needs more than ${LIMITS.folders} folders. Use only supplied counts; never invent or estimate them.
${presentationInstruction("that names what is piling up")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    drawers: {
      type: "array",
      minItems: LIMITS.min,
      maxItems: LIMITS.max,
      description: "Cabinet drawers from the top down, one per category.",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          label: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "Category name." },
          value: { type: "integer", minimum: 0, maximum: LIMITS.count, description: "Supplied whole count." },
        },
        required: ["label", "value"],
      },
    },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Plural noun for what is counted." },
    markValue: { type: "integer", minimum: 1, maximum: LIMITS.count, description: `Units one folder stands for; every value divides by it, at most ${LIMITS.folders} folders a drawer.` },
  },
  required: ["drawers", "unit", "markValue"],
};

export const options = {
  accent: { type: "color", label: "Folder tabs", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const markValue = requiredNumber(value.markValue, "markValue", { min: 1, max: LIMITS.count, integer: true });
  const drawers = requireList(value.drawers, "drawers", { min: LIMITS.min, max: LIMITS.max, noun: "drawers" }).map((drawer, index) => {
    const field = `drawers[${index}]`;
    requireKnownFields(requireObject(drawer, field), field, responseSchema.properties.drawers.items.properties);
    const count = requiredNumber(drawer.value, `${field}.value`, { min: 0, max: LIMITS.count, integer: true });
    if (count % markValue !== 0) throw new TypeError(`${field}.value ${count} is not a whole number of folders at ${markValue} per folder; choose a markValue that divides every value`);
    if (count / markValue > LIMITS.folders) throw new TypeError(`${field}.value ${count} needs ${count / markValue} folders at ${markValue} per folder; choose a markValue that gives at most ${LIMITS.folders}`);
    return { label: requiredText(drawer.label, `${field}.label`, { max: LIMITS.label }), value: count };
  });
  requireDistinctText(drawers.map((drawer) => drawer.label), "drawers labels");
  if (drawers.every((drawer) => drawer.value === 0)) throw new TypeError("Every drawer is empty; at least one needs a count above zero");
  return { ...presentationText(value), drawers, unit: requiredText(value.unit, "unit", { max: LIMITS.unit }), markValue };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutFilingCabinet(parameters, measureText, options, localize);
  return { body: React.createElement(FilingCabinetBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
