import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireChoice, requireDistinctText, requireKnownFields, requireList, requiredExactText,
} from "svgdiagram-ai/kit";
import { measure, Body } from "./people-succession-cover.jsx";

export const id = "people-succession-cover";
const readiness=["now","developing"];
const rolesFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 21},
};
const candidatesFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 21},
};
const assessmentsFields = {
  from: {"type": "string", "minLength": 1, "maxLength": 21},
  to: {"type": "string", "minLength": 1, "maxLength": 21},
  kind: {type: "string", enum: readiness},
};
export const systemInstruction = `Map candidates against critical roles and show a maximum set of simultaneous ready-now assignments. One candidate can cover only one vacant position at a time. Supply named roles, available candidates and unique role–candidate readiness assessments. Readiness is now or developing. When multiple maximum assignments exist, supplied order determines the displayed example. Preserve supplied values and labels. ${presentationInstruction("that names the subject")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    roles: { type: "array", minItems: 2, maxItems: 8, items: { type: "object", additionalProperties: false, properties: rolesFields, required: Object.keys(rolesFields) } },
    candidates: { type: "array", minItems: 2, maxItems: 8, items: { type: "object", additionalProperties: false, properties: candidatesFields, required: Object.keys(candidatesFields) } },
    assessments: { type: "array", minItems: 0, maxItems: 64, items: { type: "object", additionalProperties: false, properties: assessmentsFields, required: Object.keys(assessmentsFields) } },
  },
  required: ["roles", "candidates", "assessments"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const roles = requireList(input.roles, "roles", { min: 2, max: 8, noun: "roles" }).map((item, i) => {
    const field = `roles[${i}]`;
    requireKnownFields(item, field, rolesFields);
    return {
      label: requiredExactText(item.label, field + ".label", { max: 21 }),
    };
  });
  requireDistinctText(roles.map(item => item.label), "roles labels");
  const candidates = requireList(input.candidates, "candidates", { min: 2, max: 8, noun: "candidates" }).map((item, i) => {
    const field = `candidates[${i}]`;
    requireKnownFields(item, field, candidatesFields);
    return {
      label: requiredExactText(item.label, field + ".label", { max: 21 }),
    };
  });
  requireDistinctText(candidates.map(item => item.label), "candidates labels");
  const assessments = requireList(input.assessments, "assessments", { min: 0, max: 64, noun: "assessments" }).map((item, i) => {
    const field = `assessments[${i}]`;
    requireKnownFields(item, field, assessmentsFields);
    return {
      from: requiredExactText(item.from, field + ".from", { max: 21 }),
      to: requiredExactText(item.to, field + ".to", { max: 21 }),
      kind: requireChoice(item.kind, field + ".kind", readiness),
    };
  });

  const pairs=new Set();
  for(const a of assessments){const key=JSON.stringify([a.from,a.to]);if(!roles.some(r=>r.label===a.from)||!candidates.some(c=>c.label===a.to)||pairs.has(key)) throw new TypeError("readiness must uniquely link a supplied role and candidate");pairs.add(key);}
  return { ...presentationText(input), roles, candidates, assessments };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = measure(parameters, measureText, options, localize);
  return { body: React.createElement(Body, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
