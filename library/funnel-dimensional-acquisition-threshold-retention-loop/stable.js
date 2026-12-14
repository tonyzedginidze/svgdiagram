import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requiredText,
} from "svgdiagram-ai/kit";
import { AcquisitionLoopBody, layoutAcquisitionLoop } from "./funnel-dimensional-acquisition-threshold-retention-loop.jsx";

export const id = "funnel-dimensional-acquisition-threshold-retention-loop";
const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const stageProperties = { title: text(18) };
const records = count => ({ type: "array", minItems: count, maxItems: count,
  items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title"] } });
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    steps: records(2),
    subject: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title"] },
    stages: records(3),
  },
  required: ["steps", "subject", "stages"],
};

export const systemInstruction = `Show two one-time acquisition or qualification steps narrowing into one supplied shared threshold, then three recurring stages that form a closed continuing loop. Suitable for lead qualification into ongoing customer use, applicant qualification into employee development, or first purchase into replenishment. steps contains exactly two titles in forward execution order; subject.title names the one threshold role or state, drawn once on the entry throat; stages contains exactly three recurring titles in clockwise execution order. Every title has up to 18 characters. For example, Lead → Qualified → Customer enters Use → Support → Renew → Use. The return goes from the third recurring stage directly to the first recurring stage, downstream of the threshold; do not repeat acquisition, onboarding or the threshold on every renewal. The input taper physically joins the continuing ring rather than connecting separate panels. All titles are distinct, and repeated cycling is expressed by the closed path, not a duplicate stage record. The taper, stage areas, durations and depth are schematic, with no measured counts, percentages, rates, strength or guaranteed success. Preserve supplied role wording, memberships and order; never invent a threshold, stage, quantity, completion or causal claim. ${presentationInstruction("that names the acquisition and recurring activity")}`;

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish,
  accent: { type: "color", label: "Joined lifecycle", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stage = (entry, field) => {
    requireKnownFields(entry, field, stageProperties);
    return { title: requiredText(entry.title, `${field}.title`, { max: 18 }) };
  };
  const steps = requireList(value.steps, "steps", { min: 2, max: 2, noun: "one-time qualification steps" })
    .map((entry, index) => stage(entry, `steps[${index}]`));
  const subject = stage(value.subject, "subject");
  const stages = requireList(value.stages, "stages", { min: 3, max: 3, noun: "recurring stages" })
    .map((entry, index) => stage(entry, `stages[${index}]`));
  requireDistinctText([...steps, subject, ...stages].map(entry => entry.title), "entry, threshold and recurring titles");
  return { ...presentationText(value), steps, subject, stages };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutAcquisitionLoop(parameters, measureText, options);
  return {
    body: React.createElement(AcquisitionLoopBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
