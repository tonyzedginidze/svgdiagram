import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText,
  requireAllOrNone, requireDistinctText, requireKnownFields, requireList, requireObject, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { BraidedKnotBody, layoutBraidedKnot } from "./process-braided-knot-convergence.jsx";

export const id = "process-braided-knot-convergence";

const LIMITS = Object.freeze({ count: 3, title: 22, description: 44 });

export const systemInstruction = `Show a six-point convergence diagram where ${LIMITS.count} left inputs converge through a braided three-coil center knot into ${LIMITS.count} right outputs. Use when three sources, pillars, or streams combine through a shared core to deliver three outcomes, products, or deliverables across any domain.
Give inputs in top-to-bottom order, exactly ${LIMITS.count} of them, and outputs in top-to-bottom order, exactly ${LIMITS.count} of them. Each input and output has a title of 1 to ${LIMITS.title} characters (distinct within its side), an optional description of 1 to ${LIMITS.description} characters stating specifically what it contributes or delivers (give description for every input and output, or for none), and one icon id: a Tabler icon that fits (such as tabler:activity, tabler:headset, tabler:receipt, tabler:route, tabler:sparkles, tabler:shield-check) or the thesvg-color logo of a named product, company or technology, taking its -light variant when it has one. Never invent figures or filler.
${presentationInstruction("that names the convergence and what it connects")}`;

const armProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
};

const armArraySchema = {
  type: "array",
  minItems: LIMITS.count,
  maxItems: LIMITS.count,
  items: { type: "object", additionalProperties: false, properties: armProperties, required: ["title", "icon"] },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    inputs: armArraySchema,
    outputs: armArraySchema,
  },
  required: ["inputs", "outputs"],
};

export const options = Object.fromEntries(["typography", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validArm(arm, path) {
  requireObject(arm, path);
  requireKnownFields(arm, path, armProperties);
  const description = optionalText(arm.description, `${path}.description`, { max: LIMITS.description });
  return {
    title: requiredText(arm.title, `${path}.title`, { max: LIMITS.title }),
    ...(description !== undefined && { description }),
    icon: requiredIcon(arm.icon, `${path}.icon`),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const inputs = requireList(value.inputs, "inputs", { min: LIMITS.count, max: LIMITS.count, noun: "inputs" })
    .map((arm, index) => validArm(arm, `inputs[${index}]`));
  const outputs = requireList(value.outputs, "outputs", { min: LIMITS.count, max: LIMITS.count, noun: "outputs" })
    .map((arm, index) => validArm(arm, `outputs[${index}]`));
  requireDistinctText(inputs.map((arm) => arm.title), "input titles");
  requireDistinctText(outputs.map((arm) => arm.title), "output titles");
  requireAllOrNone([...inputs, ...outputs], "description", "Give description for every input and output, or for none");
  return {
    ...presentationText(value),
    inputs,
    outputs,
  };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutBraidedKnot(parameters, measureText, options);
  return { body: React.createElement(BraidedKnotBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
