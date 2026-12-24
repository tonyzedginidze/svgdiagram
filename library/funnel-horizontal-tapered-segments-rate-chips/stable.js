import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalPercentage, optionalText, presentationInstruction, presentationText, requireAllOrNone, requireList,
  requireObject, requiredText,
} from "svgdiagram-ai/kit";
import { HorizontalFunnelBody, layoutHorizontalFunnel } from "./funnel-horizontal-tapered-segments-rate-chips.jsx";

export const id = "funnel-horizontal-tapered-segments-rate-chips";

export const systemInstruction = `Show three to six stages of a narrowing funnel, such as sales conversion, hiring, or filtering. Horizontal tapered segments show stage order, not quantities; the drawing visibly labels its schematic shape.
Give each stage a title of 1 to 28 characters and an optional informative description of 1 to 56 characters. Use supplied facts or general knowledge to describe stages. Give an optional value of 1 to 12 characters only when the request supplies the count, amount, or percentage; preserve its meaning and units, never invent values, and give a value for every stage or none. Give an optional rate of 2 to 6 characters only when the request explicitly supplies the percentage reaching that stage from the previous stage. Rates must be between 0% and 100%; preserve up to two decimal places. Never give the first stage a rate; give rates for every later stage or none. Do not calculate rates from display values or substitute cumulative shares for previous-stage rates. Never invent numbers, dates, or quantities. ${presentationInstruction("that names the funnel")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array",
      minItems: 3,
      maxItems: 6,
      items: {
        type: "object",
        properties: {
          title: { type: "string", minLength: 1, maxLength: 28 },
          description: { type: "string", minLength: 1, maxLength: 56 },
          value: { type: "string", minLength: 1, maxLength: 12 },
          rate: { type: "string", minLength: 2, maxLength: 6 },
        },
        required: ["title"],
      },
    },
  },
  required: ["stages"],
};

export const options = {
  ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => !name.startsWith("icon"))),
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validStage(stage, index) {
  const field = `stages[${index}]`;
  requireObject(stage, field);
  const description = optionalText(stage.description, `${field}.description`, { max: 56 });
  const value = optionalText(stage.value, `${field}.value`, { max: 12 });
  const rate = optionalPercentage(optionalText(stage.rate, `${field}.rate`, { max: 6 }), `${field}.rate`);
  if (rate !== undefined && Number(rate.replace("%", "").replace(",", ".").trim()) > 100) throw new TypeError(`${field}.rate must be between 0% and 100%`);
  if (index === 0 && rate !== undefined) throw new TypeError("stages[0].rate must be left out: the first stage has no previous stage");
  return {
    title: requiredText(stage.title, `${field}.title`, { max: 28 }),
    ...(description !== undefined && { description }),
    ...(value !== undefined && { value }),
    ...(rate !== undefined && { rate }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.stages, "stages", { min: 3, max: 6, noun: "stages" });
  const stages = value.stages.map(validStage);
  requireAllOrNone(stages, "value", "Give a value for every stage or for none");
  requireAllOrNone(stages.slice(1), "rate", "Give a rate for every stage after the first or for none");
  return { ...presentationText(value), stages };
}

export function render({ title, subtext, stages }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutHorizontalFunnel(stages, measureText, options, localize);
  return {
    body: React.createElement(HorizontalFunnelBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
