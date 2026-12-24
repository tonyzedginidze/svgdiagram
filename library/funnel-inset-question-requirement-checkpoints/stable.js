import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireList, requireObject, requiredExactText, requiredText } from "svgdiagram-ai/kit";
import { CheckpointFunnelBody, layoutCheckpointFunnel } from "./funnel-inset-question-requirement-checkpoints.jsx";

export const id = "funnel-inset-question-requirement-checkpoints";
export const systemInstruction = `Show an ordered sequence of decision stages as a schematic taper, where every boundary between adjacent stages is a checkpoint pairing the question asked there with the requirement for advancing. Suits buyer journeys, hiring pipelines, grant or admissions review, idea screening and vendor selection. Give 3 to 4 stages in supplied order. Each stage has a unique exact id of 1 to 20 characters, a title of 1 to 28 characters naming the stage or decision, and a description of 1 to 65 characters stating its objective. Give exactly one edge for each adjacent stage pair in stage order. Each edge has from and to matching the exact adjacent stage ids, a label of 1 to 48 characters holding the question asked at that boundary, and a description of 1 to 70 characters holding the supplied requirement for advancing. Preserve every stage and boundary assignment. Requirements are proposed conditions, never completed checks or inferred readiness. Never invent evidence, approval, dates, amounts or conversion data. Taper and stage spacing are schematic; width does not represent volume or likelihood. When the request is a made-up example, say so briefly in the subtext; never label the request's own plan as illustrative. ${presentationInstruction("that names the staged decision")}`;
const text = maxLength => ({ type: "string", minLength: 1, maxLength });
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: { type: "array", minItems: 3, maxItems: 4, items: { type: "object", additionalProperties: false, properties: { id: text(20), title: text(28), description: text(65) }, required: ["id", "title", "description"] } },
    edges: { type: "array", minItems: 2, maxItems: 3, items: { type: "object", additionalProperties: false, properties: { from: text(20), to: text(20), label: text(48), description: text(70) }, required: ["from", "to", "label", "description"] } },
  }, required: ["stages", "edges"],
};
const STAGE_STYLE_OPTIONS = ["cardShape", "cardFill", "colors", "palette", "borderWeight", "shadow", "typography", "spacing", "finish"];
export const options = {
  ...Object.fromEntries(STAGE_STYLE_OPTIONS.map(name => [name, DESIGN_STYLE_OPTIONS[name]])),
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};
export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.stages, "stages", { min: 3, max: 4, noun: "stages" });
  requireList(value.edges, "edges", { min: 2, max: 3, noun: "boundary checkpoints" });
  const stages = value.stages.map((stage, i) => {
    const field = `stages[${i}]`;
    requireKnownFields(stage, field, responseSchema.properties.stages.items.properties);
    return { id: requiredExactText(stage.id, `${field}.id`, { max: 20 }), title: requiredText(stage.title, `${field}.title`, { max: 28 }), description: requiredText(stage.description, `${field}.description`, { max: 65 }) };
  });
  if (new Set(stages.map(stage => stage.id)).size !== stages.length) throw new TypeError("Stage ids must be unique");
  if (value.edges.length !== stages.length - 1) throw new TypeError("Give exactly one checkpoint for every adjacent stage pair");
  const edges = value.edges.map((edge, i) => {
    const field = `edges[${i}]`;
    requireKnownFields(edge, field, responseSchema.properties.edges.items.properties);
    const from = requiredExactText(edge.from, `${field}.from`, { max: 20 });
    const to = requiredExactText(edge.to, `${field}.to`, { max: 20 });
    if (from !== stages[i].id || to !== stages[i + 1].id) throw new TypeError(`${field} must connect exact adjacent stages ${stages[i].id} and ${stages[i + 1].id} in supplied order`);
    return { from, to, label: requiredText(edge.label, `${field}.label`, { max: 48 }), description: requiredText(edge.description, `${field}.description`, { max: 70 }) };
  });
  return { ...presentationText(value), stages, edges };
}
export function render({ title, subtext, stages, edges }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCheckpointFunnel(stages, edges, measureText, options, localize);
  return { body: React.createElement(CheckpointFunnelBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
