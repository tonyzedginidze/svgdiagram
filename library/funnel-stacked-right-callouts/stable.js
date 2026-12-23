import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireAllOrNone, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { FunnelBody, layoutFunnel } from "./funnel-stacked-right-callouts.jsx";

export const id = "funnel-stacked-right-callouts";

export const systemInstruction = `Show a funnel: stages in order where each stage keeps fewer people or items than the one before, such as a sales or marketing funnel, a conversion funnel, a hiring pipeline, or a filtering process.
Give three to six stages from the widest to the narrowest. The shape is schematic: band widths do not encode values or conversion rates. For each stage give a title of 1–40 characters, an optional one-sentence description of 1–90 characters, and one icon id. Give each stage a value (a count, a percentage, or an amount, such as 12,400 or 32% or $1.2M) only when the request gives the numbers; never invent them, use one consistent unit or measure across stages, and then give a value for every stage or for none. Make every description specific and informative: use the facts the request gives and your own knowledge to fill in what it leaves out. ${presentationInstruction("that names the funnel")}
Icons: use a Tabler icon that fits the stage (such as tabler:users, tabler:search, tabler:shopping-cart, tabler:heart, tabler:filter). When a stage is about a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:google-ads, thesvg-color:hubspot, thesvg-color:stripe).`;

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
          title: { type: "string", maxLength: 40 },
          description: { type: "string", maxLength: 90 },
          icon: { type: "string", maxLength: 64 },
          value: { type: "string", maxLength: 12 },
        },
        required: ["title", "icon"],
      },
    },
  },
  required: ["stages"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validStage(stage, index) {
  const field = `stages[${index}]`;
  requireObject(stage, field);
  const description = optionalText(stage.description, `${field}.description`, { max: 90 });
  const value = optionalText(stage.value, `${field}.value`, { max: 12 });
  return {
    title: requiredText(stage.title, `${field}.title`, { max: 40 }),
    ...(description !== undefined && { description }),
    icon: requiredIcon(stage.icon, `${field}.icon`),
    ...(value !== undefined && { value }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.stages, "stages", { min: 3, max: 6, noun: "stages" });
  const stages = value.stages.map(validStage);
  requireAllOrNone(stages, "value", "Give a value for every stage or for none");
  return { ...presentationText(value), stages };
}

export function render({ title, subtext, stages }, { measureText, options, label }) {
  const layout = layoutFunnel(stages, measureText, options, label);
  return {
    body: React.createElement(FunnelBody, { stages, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
