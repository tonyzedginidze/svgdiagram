import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  requireList,
  requiredText,
  requiredExactText,
} from "svgdiagram-ai/kit";
import {
  Body,
  layout,
} from "./cycle-overlapping-iris-blades-shared-opening.jsx";
export const id = "cycle-overlapping-iris-blades-shared-opening";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const object = (properties) => ({
  type: "object",
  additionalProperties: false,
  properties,
  required: Object.keys(properties),
});
const list = (items, minItems, maxItems) => ({
  type: "array",
  items,
  minItems,
  maxItems,
});
const stageProperties = { title: text(20) };
const subjectProperties = { title: text(24) };
const properties = {
  stages: list(object(stageProperties), 4, 6),
  subject: object(subjectProperties),
  relation: text(80),
};
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...properties },
  required: Object.keys(properties),
};
export const options = {
  ...Object.fromEntries(
    ["typography", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]),
  ),
};
export const systemInstruction = `Show four to six ordered repeating stages as overlapping swept blades around one shared purpose. Each stage has title up to 20. Subject has title up to 24. Give relation up to 80 identifying clockwise cycle order and schematic blade areas. Stage numbering derives from supplied order. The shared opening is a composition device, not an optical aperture, physical shutter, progress gauge or elapsed-time scale. Never invent dates, amounts, evidence, commitments or successful outcomes. Preserve source identities, membership and supplied order. Identify fictional examples in subtext. ${presentationInstruction("that names the relationship")}`;
function record(value, field, properties) {
  requireKnownFields(value, field, properties);
  return Object.fromEntries(
    Object.entries(properties).map(([key, schema]) => [
      key,
      ["id", "group", "from", "to", "owner", "stage"].includes(key)
        ? requiredExactText(value[key], `${field}.${key}`, {
            max: schema.maxLength,
          })
        : requiredText(value[key], `${field}.${key}`, {
            max: schema.maxLength,
          }),
    ]),
  );
}
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireList(value.stages, "stages", { min: 4, max: 6, noun: "cycle stages" });
  const stages = value.stages.map((r, i) =>
    record(r, `stages[${i}]`, stageProperties),
  );
  return {
    ...presentationText(value),
    stages,
    subject: record(value.subject, "subject", subjectProperties),
    relation: requiredText(value.relation, "relation", { max: 80 }),
  };
}
export function render(parameters, { measureText, options }) {
  const measured = layout(parameters, measureText, options);
  return {
    body: React.createElement(Body, { layout: measured, parameters, options }),
    width: measured.width,
    height: measured.height,
    text: presentationText(parameters),
  };
}
export default {
  id,
  responseSchema,
  systemInstruction,
  options,
  validate,
  render,
};
