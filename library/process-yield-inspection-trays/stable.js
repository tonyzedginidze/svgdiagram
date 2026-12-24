import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { InspectionTraysBody, layoutInspectionTrays } from "./process-yield-inspection-trays.jsx";

export const id = "process-yield-inspection-trays";
export const systemInstruction = `Show one cohort passing through 2 to 4 ordered inspection gates. Use for production samples, shipment checks, or application reviews. Supply startCount as a whole count from 6 to 24. Give each stage a distinct label up to 20 characters and its whole rejectedCount, which cannot exceed the number arriving. A token represents one unit, with no tracking of unit identity. Do not invent counts or stage labels. ${presentationInstruction("that names the cohort or inspection")}`;
const LIMITS = Object.freeze({ start: { min: 6, max: 24 }, stages: { min: 2, max: 4 }, label: 20 });
const stageProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  rejectedCount: { type: "integer", minimum: 0, maximum: LIMITS.start.max },
};

export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    startCount: { type: "integer", minimum: LIMITS.start.min, maximum: LIMITS.start.max },
    stages: {
      type: "array", minItems: LIMITS.stages.min, maxItems: LIMITS.stages.max,
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: Object.keys(stageProperties) },
    },
  },
  required: ["startCount", "stages"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const startCount = requiredNumber(input.startCount, "startCount", { ...LIMITS.start, integer: true });
  const stages = requireList(input.stages, "stages", { ...LIMITS.stages, noun: "inspection gates" }).map((stage, i) => {
    const field = `stages[${i}]`;
    requireKnownFields(stage, field, stageProperties);
    return {
      label: requiredText(stage.label, `${field}.label`, { max: LIMITS.label }),
      rejectedCount: requiredNumber(stage.rejectedCount, `${field}.rejectedCount`, { min: 0, max: LIMITS.start.max, integer: true }),
    };
  });
  requireDistinctText(stages.map(({ label }) => label), "gate labels");
  let arriving = startCount;
  for (const [index, { rejectedCount }] of stages.entries()) {
    arriving -= rejectedCount;
    if (arriving < 0) throw new TypeError(`stages[${index}] rejects more units than arrived`);
  }
  return { ...presentationText(input), startCount, stages };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutInspectionTrays(parameters, measureText, options, localize);
  return { body: React.createElement(InspectionTraysBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
