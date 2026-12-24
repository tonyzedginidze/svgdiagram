import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { BrickColumnsBody, layoutBrickColumns } from "./chart-brick-stack-columns.jsx";

export const id = "chart-brick-stack-columns";

const LIMITS = Object.freeze({ bars: { min: 3, max: 6 }, count: { min: 1, max: 10 }, label: 22, description: 64, unit: 28 });

const barFields = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  count: { type: "integer", minimum: LIMITS.count.min, maximum: LIMITS.count.max, description: "Whole units in this column; one brick is drawn per unit." },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const systemInstruction = `Compare a few small whole-number counts as columns of stacked toy bricks, one brick per unit, with each count on its top brick and its label and description above the stack. Use it for approved hires by team, features shipped per quarter, new stores per region, enterprise deals by segment, or any small count where each unit is a building block.
Give the unit, up to ${LIMITS.unit} characters, saying what one brick stands for, such as 1 approved hire or 1 new store. Give ${LIMITS.bars.min} to ${LIMITS.bars.max} bars in the request's order, each with a label of 1 to ${LIMITS.label} characters, a whole count from ${LIMITS.count.min} to ${LIMITS.count.max}, and a description of 1 to ${LIMITS.description} characters saying specifically what that column's units are for. Counts come only from the request: never invent, rescale or round them. Bar labels differ from each other.
${presentationInstruction("that names what is being counted")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "What one brick stands for, such as 1 approved hire." },
    bars: { type: "array", minItems: LIMITS.bars.min, maxItems: LIMITS.bars.max, items: { type: "object", additionalProperties: false, properties: barFields, required: Object.keys(barFields) } },
  },
  required: ["unit", "bars"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validBar(bar, index) {
  const path = `bars[${index}]`;
  requireKnownFields(bar, path, barFields);
  return {
    label: requiredText(bar.label, `${path}.label`, { max: LIMITS.label }),
    count: requiredNumber(bar.count, `${path}.count`, { ...LIMITS.count, integer: true }),
    description: requiredText(bar.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const unit = requiredText(value.unit, "unit", { max: LIMITS.unit });
  const bars = requireList(value.bars, "bars", { ...LIMITS.bars, noun: "bars" }).map(validBar);
  requireDistinctText(bars.map((bar) => bar.label), "bar labels");
  return { ...presentationText(value), unit, bars };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBrickColumns(parameters, measureText, options, localize);
  return { body: React.createElement(BrickColumnsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
