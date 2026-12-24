import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireList, requireObject, requiredExactText, requiredIcon, requiredText } from "svgdiagram-ai/kit";
import { QuarterLoopBody, layoutQuarterLoop } from "./cycle-quarter-panels-stage-output-inner-loop.jsx";

export const id = "cycle-quarter-panels-stage-output-inner-loop";
const text = max => ({ type: "string", minLength: 1, maxLength: max });
const stageProperties = { id: text(20), title: text(28), description: text(72), icon: text(64) };
const outputProperties = { stage: text(20), title: text(36) };
const quarters = properties => ({ type: "array", minItems: 4, maxItems: 4, items: { type: "object", additionalProperties: false, properties, required: Object.keys(properties) } });
export const responseSchema = { type: "object", additionalProperties: false, properties: { ...STABLE_RESPONSE_PROPERTIES, center: text(40), stages: quarters(stageProperties), outputs: quarters(outputProperties) }, required: ["center", "stages", "outputs"] };
export const systemInstruction = `Show a four-part recurring loop in four structural quarter fields, starting top left and continuing clockwise, such as a service improvement cycle, an editorial planning routine, a quarterly operating review or a study-practice-test-reflect learning cycle. Give center of 1 to 40 characters naming the question or goal the loop keeps returning to. Give exactly four stages in supplied recurring order. Each has a unique exact id of 1 to 20 characters, title of 1 to 28 characters, description of 1 to 72 characters describing its activity and a supported icon. Give exactly four outputs, one for each stage, in any supplied order. Each output has stage exactly referencing its producing stage id and title of 1 to 36 characters naming the work product. Preserve stage-output correspondence. The loop represents intended recurrence, not measured causation, verified findings, completion or guaranteed success. Equal quarter areas do not represent amounts, timing or priority. Use supplied facts and specific informative descriptions; never invent quantities, dates, commitments or results. Identify proposed or fictional examples visibly in subtext. ${presentationInstruction("that names the recurring loop")} Use fitting Tabler icons such as tabler:ear, tabler:filter, tabler:flask and tabler:refresh; use thesvg-color logos for named companies or products, choosing the -light variant where available.`;
export const options = {
  ...Object.fromEntries(["cardShape", "borderWeight", "shadow", "finish", "typography", "spacing", "iconShape", "iconSize", "iconPaint", "iconShell"].map(key => [key, DESIGN_STYLE_OPTIONS[key]])),
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};
export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.stages, "stages", { min: 4, max: 4, noun: "quarter stages" });
  requireList(value.outputs, "outputs", { min: 4, max: 4, noun: "stage outputs" });
  const stages = value.stages.map((stage, i) => {
    const field = `stages[${i}]`;
    requireObject(stage, field);
    requireKnownFields(stage, field, stageProperties);
    return { id: requiredExactText(stage.id, `${field}.id`, { max: 20 }), title: requiredText(stage.title, `${field}.title`, { max: 28 }), description: requiredText(stage.description, `${field}.description`, { max: 72 }), icon: requiredIcon(stage.icon, `${field}.icon`) };
  });
  if (new Set(stages.map(stage => stage.id)).size !== 4) throw new TypeError("Quarter stage ids must be distinct");
  const outputs = value.outputs.map((output, i) => {
    const field = `outputs[${i}]`;
    requireObject(output, field);
    requireKnownFields(output, field, outputProperties);
    const stage = requiredExactText(output.stage, `${field}.stage`, { max: 20 });
    if (!stages.some(activity => activity.id === stage)) throw new TypeError(`Unknown producing stage: ${stage}`);
    return { stage, title: requiredText(output.title, `${field}.title`, { max: 36 }) };
  });
  if (new Set(outputs.map(output => output.stage)).size !== 4) throw new TypeError("Each quarter stage requires exactly one output");
  return { ...presentationText(value), center: requiredText(value.center, "center", { max: 40 }), stages, outputs };
}
export function render({ title, subtext, center, stages, outputs }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutQuarterLoop(center, stages, outputs, measureText, options, localize);
  return { body: React.createElement(QuarterLoopBody, { layout, stages, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
