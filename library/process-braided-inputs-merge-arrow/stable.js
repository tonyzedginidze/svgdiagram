import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireAllOrNone, requireDistinctText, requireKnownFields,
  requireList, requireObject, requiredIcon, requiredNumber, requiredText, sharesOf,
} from "svgdiagram-ai/kit";
import { BraidedInputsBody, layoutBraidedInputs } from "./process-braided-inputs-merge-arrow.jsx";

export const id = "process-braided-inputs-merge-arrow";

// The narrowest share a strand can be drawn at and still read as a strand beside the widest.
const LIMITS = Object.freeze({ inputs: { min: 2, max: 4 }, title: 24, description: 56, outcomeTitle: 28, outcomeDescription: 40, unit: 16, value: 1e9, minSharePercent: 12 });

export const systemInstruction = `Show ${LIMITS.inputs.min} to ${LIMITS.inputs.max} separate inputs combining into one outcome: each input starts as its own labeled strand, the strands braid together over and under each other, and they merge into one arrow naming the outcome. Use for teams' workstreams combining into a launch, data sources feeding one model, funding sources behind one project, departments merging into one organisation or research strands informing one decision.
Give inputs in top-to-bottom order, ${LIMITS.inputs.min} to ${LIMITS.inputs.max} of them, each with a distinct title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what that input contributes, and one icon id: a Tabler icon that fits (such as tabler:code, tabler:speakerphone, tabler:database, tabler:coin, tabler:users, tabler:flask) or the thesvg-color logo of a named product, company or technology, taking its -light variant when it has one. Give value, a positive number, only when the request supplies an amount for every input on one common basis (effort, budget, headcount, records); then each strand's width shows its share of the total. Give value for every input or for none, and unit, 1 to ${LIMITS.unit} characters, only with values and only when the request states it. Every value must be at least ${LIMITS.minSharePercent}% of the total. Never invent, round or adjust amounts. outcome holds the combined result: a title of 1 to ${LIMITS.outcomeTitle} characters, a description of 1 to ${LIMITS.outcomeDescription} characters and an icon id chosen the same way.
${presentationInstruction("that names the combined effort and its outcome")}`;

const inputProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
  value: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.value, description: "Supplied amount on the inputs' common basis; given for every input or for none." },
};
const outcomeProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.outcomeTitle },
  description: { type: "string", minLength: 1, maxLength: LIMITS.outcomeDescription },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    inputs: {
      type: "array", minItems: LIMITS.inputs.min, maxItems: LIMITS.inputs.max,
      items: { type: "object", additionalProperties: false, properties: inputProperties, required: ["title", "description", "icon"] },
    },
    outcome: { type: "object", additionalProperties: false, properties: outcomeProperties, required: ["title", "description", "icon"] },
  },
  required: ["inputs", "outcome"],
};

export const options = Object.fromEntries(["typography", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validInput(input, index) {
  const path = `inputs[${index}]`;
  requireObject(input, path);
  requireKnownFields(input, path, inputProperties);
  return {
    title: requiredText(input.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(input.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(input.icon, `${path}.icon`),
    ...(input.value !== undefined && { value: requiredNumber(input.value, `${path}.value`, { min: Number.MIN_VALUE, max: LIMITS.value }) }),
  };
}

function validOutcome(outcome) {
  requireObject(outcome, "outcome");
  requireKnownFields(outcome, "outcome", outcomeProperties);
  return {
    title: requiredText(outcome.title, "outcome.title", { max: LIMITS.outcomeTitle }),
    description: requiredText(outcome.description, "outcome.description", { max: LIMITS.outcomeDescription }),
    icon: requiredIcon(outcome.icon, "outcome.icon"),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const inputs = requireList(value.inputs, "inputs", { ...LIMITS.inputs, noun: "inputs" }).map(validInput);
  requireDistinctText(inputs.map((input) => input.title), "input titles");
  requireAllOrNone(inputs, "value", "Give value for every input or for none");
  const valued = inputs[0].value !== undefined;
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  if (unit !== undefined && !valued) throw new TypeError("unit needs values on the inputs");
  if (valued) {
    sharesOf(inputs.map((input) => input.value)).forEach((share, index) => {
      if (share * 100 < LIMITS.minSharePercent) throw new TypeError(`inputs[${index}].value is under ${LIMITS.minSharePercent}% of the total, too thin to draw as a strand`);
    });
  }
  return {
    ...presentationText(value),
    ...(unit !== undefined && { unit }),
    inputs,
    outcome: validOutcome(value.outcome),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBraidedInputs(parameters, measureText, options, localize);
  return { body: React.createElement(BraidedInputsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
