import React from "react";
import { STABLE_RESPONSE_PROPERTIES, DESIGN_STYLE_OPTIONS, presentationInstruction, presentationText, requireKnownFields, requireList, requiredText, requireDistinctText } from "svgdiagram-ai/kit";
import { SplitTrunkBody, layoutSplitTrunk } from "./process-shared-stage-trunk-split-output-ribbons.jsx";

export const id = "process-shared-stage-trunk-split-output-ribbons";
const stageProperties = { title: { type: "string", minLength: 1, maxLength: 20 }, description: { type: "string", minLength: 1, maxLength: 32 } };
const outputProperties = { title: { type: "string", minLength: 1, maxLength: 20 }, description: { type: "string", minLength: 1, maxLength: 36 } };
export const responseSchema = { type: "object", additionalProperties: false, properties: {
  ...STABLE_RESPONSE_PROPERTIES,
  stages: { type: "array", minItems: 2, maxItems: 3, items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title", "description"] } },
  outputs: { type: "array", minItems: 2, maxItems: 4, items: { type: "object", additionalProperties: false, properties: outputProperties, required: ["title", "description"] } },
}, required: ["stages", "outputs"] };
export const systemInstruction = "Explain a common preparation process that passes through two to three serial stages and then supplies two to four distinct outputs. Suitable for content production into channels, data preparation into reports or a common induction followed by role-specific materials. Each stage has a title up to 20 characters and activity description up to 32. Each output has a title up to 20 and description up to 36. All outputs share the complete serial trunk, then separate at its end; preserve supplied stage and output order. The colored output ribbons retain identity through the common trunk; their widths are schematic and imply neither quantity nor probability. Do not use this structure when branches skip stages, need independent approvals or feed back. Never invent counts, timing, evidence or completion. " + presentationInstruction("that names the common process and its outputs");
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { min: 2, max: 3 }).map((stage, index) => { const field = `stages[${index}]`; requireKnownFields(stage, field, stageProperties); return { title: requiredText(stage.title, `${field}.title`, { max: 20 }), description: requiredText(stage.description, `${field}.description`, { max: 32 }) }; });
  const outputs = requireList(value.outputs, "outputs", { min: 2, max: 4 }).map((output, index) => { const field = `outputs[${index}]`; requireKnownFields(output, field, outputProperties); return { title: requiredText(output.title, `${field}.title`, { max: 20 }), description: requiredText(output.description, `${field}.description`, { max: 36 }) }; });
  requireDistinctText(stages.map(({ title }) => title), "Stage titles");
  requireDistinctText(outputs.map(({ title }) => title), "Output titles");
  return { ...presentationText(value), stages, outputs };
}
export const options = { typography: DESIGN_STYLE_OPTIONS.typography, finish: DESIGN_STYLE_OPTIONS.finish };
export function render(parameters, { measureText, options }) {
  const layout = layoutSplitTrunk(parameters, measureText, options);
  return { body: React.createElement(SplitTrunkBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
