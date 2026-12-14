import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  LINE_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalText,
  presentationInstruction,
  presentationText,
  requireList,
  requireObject,
  requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import {
  ProcessInputOutputBody,
  layoutProcessInputOutput,
} from "./process-input-output-center-transformation.jsx";

export const id = "process-input-output-center-transformation";

const LIMITS = Object.freeze({
  inputs: { min: 1, max: 5 },
  outputs: { min: 1, max: 5 },
  itemTitle: 32,
  itemDescription: 64,
  processTitle: 36,
  processDescription: 120,
  label: 24,
});

export const systemInstruction = `Show a central process or transformation system flanked by input resources on the left and output results on the right, connected by collective flow arrows.
Give 1 to 5 inputs as raw materials, data, requests, ingredients, or factors that feed into the central process. Each input has a title of 1 to ${LIMITS.itemTitle} characters, an optional description of 1 to ${LIMITS.itemDescription} characters, and an optional icon id.
Give a central process panel with a title of 1 to ${LIMITS.processTitle} characters naming the transformation or system, an optional description of 1 to ${LIMITS.processDescription} characters, and an optional icon id.
Give 1 to 5 outputs as products, insights, deliverables, or results produced by the central process. Each output has a title of 1 to ${LIMITS.itemTitle} characters, an optional description of 1 to ${LIMITS.itemDescription} characters, and an optional icon id.
Give column headings inputsLabel, processLabel, and outputsLabel of 1 to ${LIMITS.label} characters, naming the three roles in the request's own terms and language (such as Inputs, Transformation, Outputs, or Ingredients, Kitchen, Dishes).
Icons and descriptions are independently optional on every item. Preserve every supplied input and output in its own list and keep their order; never invent missing details just to balance the columns. The arrows describe collective flow, not one-to-one pairings between inputs and outputs. Omit absent optional fields; never supply empty text or null.
Use the facts given in the request and your own knowledge; never invent numbers, percentages, durations, prices, or dates.
${presentationInstruction("that names the process or transformation")}
Icons: a Tabler icon that fits each item (such as tabler:file-text, tabler:database, tabler:settings, tabler:sparkles, tabler:chart-bar, tabler:box), and the thesvg-color logo (its -light variant when it has one) for a named product, company, or technology.`;

const itemSchema = {
  type: "object",
  properties: {
    title: { type: "string", minLength: 1, maxLength: LIMITS.itemTitle },
    description: { type: "string", minLength: 1, maxLength: LIMITS.itemDescription },
    icon: { type: "string", minLength: 1, maxLength: 64 },
  },
  required: ["title"],
};

const processSchema = {
  type: "object",
  properties: {
    title: { type: "string", minLength: 1, maxLength: LIMITS.processTitle },
    description: { type: "string", minLength: 1, maxLength: LIMITS.processDescription },
    icon: { type: "string", minLength: 1, maxLength: 64 },
  },
  required: ["title"],
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    inputs: {
      type: "array",
      minItems: LIMITS.inputs.min,
      maxItems: LIMITS.inputs.max,
      items: itemSchema,
    },
    process: processSchema,
    outputs: {
      type: "array",
      minItems: LIMITS.outputs.min,
      maxItems: LIMITS.outputs.max,
      items: itemSchema,
    },
    inputsLabel: { type: "string", minLength: 1, maxLength: LIMITS.label },
    processLabel: { type: "string", minLength: 1, maxLength: LIMITS.label },
    outputsLabel: { type: "string", minLength: 1, maxLength: LIMITS.label },
  },
  required: ["inputs", "process", "outputs", "inputsLabel", "processLabel", "outputsLabel"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validItem(item, path) {
  requireObject(item, path);
  const title = requiredText(item.title, `${path}.title`, { max: LIMITS.itemTitle });
  const description = optionalText(item.description, `${path}.description`, { max: LIMITS.itemDescription });
  const icon = item.icon !== undefined ? requiredIcon(item.icon, `${path}.icon`) : undefined;
  return {
    title,
    ...(description !== undefined && { description }),
    ...(icon !== undefined && { icon }),
  };
}

function validItemList(list, listName) {
  const limits = listName === "inputs" ? LIMITS.inputs : LIMITS.outputs;
  requireList(list, listName, { ...limits, noun: listName });
  return list.map((item, index) => validItem(item, `${listName}[${index}]`));
}

function validProcess(proc) {
  requireObject(proc, "process");
  const title = requiredText(proc.title, "process.title", { max: LIMITS.processTitle });
  const description = optionalText(proc.description, "process.description", { max: LIMITS.processDescription });
  const icon = proc.icon !== undefined ? requiredIcon(proc.icon, "process.icon") : undefined;
  return {
    title,
    ...(description !== undefined && { description }),
    ...(icon !== undefined && { icon }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  const inputs = validItemList(value.inputs, "inputs");
  const outputs = validItemList(value.outputs, "outputs");
  const process = validProcess(value.process);

  return {
    ...presentationText(value),
    inputs,
    process,
    outputs,
    inputsLabel: requiredText(value.inputsLabel, "inputsLabel", { max: LIMITS.label }),
    processLabel: requiredText(value.processLabel, "processLabel", { max: LIMITS.label }),
    outputsLabel: requiredText(value.outputsLabel, "outputsLabel", { max: LIMITS.label }),
  };
}

export function render(validated, { measureText, options }) {
  const layout = layoutProcessInputOutput(validated, measureText, options);
  return {
    body: React.createElement(ProcessInputOutputBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title: validated.title, subtext: validated.subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
