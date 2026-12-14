import React from "react";
import { DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredText } from "svgdiagram-ai/kit";
import { HourglassBody, layoutHourglass } from "./funnel-hourglass-tube-core.jsx";

export const id = "funnel-hourglass-tube-core";
const LIMITS = Object.freeze({ side: { min: 2, max: 6 }, label: 22, itemTitle: 24, itemDescription: 40, processTitle: 28, processDescription: 48 });
const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const itemProperties = { title: text(LIMITS.itemTitle), description: text(LIMITS.itemDescription) };
const processProperties = { title: text(LIMITS.processTitle), description: text(LIMITS.processDescription) };
const items = { type: "array", minItems: LIMITS.side.min, maxItems: LIMITS.side.max, items: { type: "object", additionalProperties: false, properties: itemProperties, required: ["title", "description"] } };

export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    inputsLabel: text(LIMITS.label),
    outputsLabel: text(LIMITS.label),
    inputs: items,
    process: { type: "object", additionalProperties: false, properties: processProperties, required: ["title", "description"] },
    outputs: items,
  },
  required: ["inputsLabel", "outputsLabel", "inputs", "process", "outputs"],
};

export const systemInstruction = `Show many inputs converging through one shared core and fanning out again to many outputs, as a horizontal hollow tube that narrows from an open mouth into a core collar and widens to a second mouth. Suits data sources feeding one platform that serves many uses, intake channels routed through one team to many services, or suppliers feeding one plant that ships to many markets. inputsLabel and outputsLabel, up to ${LIMITS.label} characters each and distinct, name the two sides in the request's terms, such as Sources and Uses. Give ${LIMITS.side.min} to ${LIMITS.side.max} inputs and ${LIMITS.side.min} to ${LIMITS.side.max} outputs, each with a title up to ${LIMITS.itemTitle} characters and a specific description up to ${LIMITS.itemDescription}; keep the supplied order and membership of each side. Give process with a title up to ${LIMITS.processTitle} characters naming the shared core and a description up to ${LIMITS.processDescription} stating what it does. Each item takes one lane, so each mouth is exactly as tall as its side's count and the throat one lane wide; inputs and outputs are collective flow through the core and imply no pairing between them. Never invent amounts, percentages or dates. ${presentationInstruction("that names the shared core and what it connects")}`;

export const options = { typography: DESIGN_STYLE_OPTIONS.typography, finish: DESIGN_STYLE_OPTIONS.finish, accent: { type: "color", label: "Accent", optional: true } };

function validateRecord(value, field, properties) {
  requireObject(value, field);
  requireKnownFields(value, field, properties);
  return Object.fromEntries(Object.entries(properties).map(([name, schema]) => [name, requiredText(value[name], `${field}.${name}`, { max: schema.maxLength })]));
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const inputsLabel = requiredText(value.inputsLabel, "inputsLabel", { max: LIMITS.label });
  const outputsLabel = requiredText(value.outputsLabel, "outputsLabel", { max: LIMITS.label });
  requireDistinctText([inputsLabel, outputsLabel], "Side headings");
  const side = field => requireList(value[field], field, { ...LIMITS.side, noun: field }).map((item, i) => validateRecord(item, `${field}[${i}]`, itemProperties));
  const inputs = side("inputs"), outputs = side("outputs");
  const process = validateRecord(value.process, "process", processProperties);
  return { ...presentationText(value), inputsLabel, outputsLabel, inputs, process, outputs };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutHourglass(parameters, measureText, options);
  return { body: React.createElement(HourglassBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, responseSchema, systemInstruction, options, validate, render };
