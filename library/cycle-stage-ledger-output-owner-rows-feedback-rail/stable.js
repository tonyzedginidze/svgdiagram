import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireList, requireObject, requiredExactText, requiredText } from "svgdiagram-ai/kit";
import { StageLedgerLoopBody, layoutStageLedgerLoop } from "./cycle-stage-ledger-output-owner-rows-feedback-rail.jsx";

export const id = "cycle-stage-ledger-output-owner-rows-feedback-rail";
export const systemInstruction = `Show a recurring loop as an ordered stage ledger under one shared goal: each stage has an activity row, the work it produces and an accountable owner, and the final stage's output returns to the first stage on a feedback rail. It suits customer learning loops, hiring or onboarding routines, editorial cycles, release reviews and continuous-improvement rounds. Give center, the shared goal of 1 to 50 characters, and centerLabel of 1 to 28 characters naming what center is, such as Shared customer promise or Team goal. Give 3 to 5 stages in supplied order. Each stage has a unique exact id of 1 to 20 characters, a title of 1 to 24 characters naming the stage, a description of 1 to 60 characters describing its activity, and an owner of 1 to 28 characters naming the accountable person or team. Give exactly one output for each stage, in any supplied output order; each has a unique exact id of 1 to 20 characters, stage matching its exact stage id, title of 1 to 30 characters naming the produced work, and description of 1 to 60 characters explaining its content. Stage and output ids must be distinct. Give exactly one edge with from matching the final stage's output id, to matching the first stage id, and label of 1 to 60 characters describing how that work informs the next round. The feedback artifact must be supplied explicitly; never invent research evidence, dates, measured rates or guaranteed outcomes. Preserve proposed versus observed status visibly in subtext; fictional examples must say illustrative. Equal stage spacing is schematic. ${presentationInstruction("that names the recurring loop")}`;
const text = maxLength => ({ type: "string", minLength: 1, maxLength });
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: text(50),
    centerLabel: text(28),
    stages: { type: "array", minItems: 3, maxItems: 5, items: { type: "object", additionalProperties: false, properties: { id: text(20), title: text(24), description: text(60), owner: text(28) }, required: ["id", "title", "description", "owner"] } },
    outputs: { type: "array", minItems: 3, maxItems: 5, items: { type: "object", additionalProperties: false, properties: { id: text(20), stage: text(20), title: text(30), description: text(60) }, required: ["id", "stage", "title", "description"] } },
    edges: { type: "array", minItems: 1, maxItems: 1, items: { type: "object", additionalProperties: false, properties: { from: text(20), to: text(20), label: text(60) }, required: ["from", "to", "label"] } },
  }, required: ["center", "centerLabel", "stages", "outputs", "edges"],
};
export const options = {
  ...Object.fromEntries(["cardShape", "cardFill", "borderWeight", "shadow", "finish", "typography", "spacing", "iconShape", "iconPaint", "iconShell"].map(key => [key, DESIGN_STYLE_OPTIONS[key]])),
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};
export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.stages, "stages", { min: 3, max: 5, noun: "stages" });
  requireList(value.outputs, "outputs", { min: 3, max: 5, noun: "outputs" });
  requireList(value.edges, "edges", { min: 1, max: 1, noun: "feedback edge" });
  const stages = value.stages.map((stage, i) => {
    const field = `stages[${i}]`;
    requireKnownFields(stage, field, responseSchema.properties.stages.items.properties);
    return { id: requiredExactText(stage.id, `${field}.id`, { max: 20 }), title: requiredText(stage.title, `${field}.title`, { max: 24 }), description: requiredText(stage.description, `${field}.description`, { max: 60 }), owner: requiredText(stage.owner, `${field}.owner`, { max: 28 }) };
  });
  const stageIds = new Set(stages.map(stage => stage.id));
  if (stageIds.size !== stages.length) throw new TypeError("Stage ids must be unique");
  const outputs = value.outputs.map((output, i) => {
    const field = `outputs[${i}]`;
    requireKnownFields(output, field, responseSchema.properties.outputs.items.properties);
    const stage = requiredExactText(output.stage, `${field}.stage`, { max: 20 });
    if (!stageIds.has(stage)) throw new TypeError(`${field}.stage must name an exact supplied stage`);
    const outputId = requiredExactText(output.id, `${field}.id`, { max: 20 });
    if (stageIds.has(outputId)) throw new TypeError(`${field}.id must be distinct from stage ids`);
    return { id: outputId, stage, title: requiredText(output.title, `${field}.title`, { max: 30 }), description: requiredText(output.description, `${field}.description`, { max: 60 }) };
  });
  if (outputs.length !== stages.length || new Set(outputs.map(output => output.stage)).size !== stages.length) throw new TypeError("Give exactly one produced output per supplied stage");
  if (new Set(outputs.map(output => output.id)).size !== outputs.length) throw new TypeError("Output ids must be unique");
  const edges = value.edges.map((edge, i) => {
    const field = `edges[${i}]`;
    requireKnownFields(edge, field, responseSchema.properties.edges.items.properties);
    const from = requiredExactText(edge.from, `${field}.from`, { max: 20 });
    const to = requiredExactText(edge.to, `${field}.to`, { max: 20 });
    const finalOutput = outputs.find(output => output.stage === stages.at(-1).id);
    if (from !== finalOutput.id || to !== stages[0].id) throw new TypeError(`${field} must return the final stage's exact output to the first stage`);
    return { from, to, label: requiredText(edge.label, `${field}.label`, { max: 60 }) };
  });
  return { ...presentationText(value), center: requiredText(value.center, "center", { max: 50 }), centerLabel: requiredText(value.centerLabel, "centerLabel", { max: 28 }), stages, outputs, edges };
}
export function render({ title, subtext, center, centerLabel, stages, outputs, edges }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutStageLedgerLoop(center, centerLabel, stages, outputs, edges, measureText, options, localize);
  return { body: React.createElement(StageLedgerLoopBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
