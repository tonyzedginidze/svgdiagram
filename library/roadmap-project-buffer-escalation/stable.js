import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { ProjectBufferBody, layoutProjectBuffer } from "./roadmap-project-buffer-escalation.jsx";

export const id = "roadmap-project-buffer-escalation";
export const systemInstruction = `Show 4 to 7 distinct checkpoints in their supplied order. Each has a label up to 20 characters, supplied progressPercent from 0 to 100, and bufferUsed as a nonnegative whole amount of the supplied buffer's common time unit. Copy the completion percentage recorded for each checkpoint, including zero and repeated values. Give a positive whole buffer, unit up to 12 characters, and exactly two ordered thresholds, each with a label up to 20 characters. startPercent and endPercent are the threshold percentages of buffer at zero and full completion. All three percentage fields use percent points: 1 represents 1%. The upper threshold must stay strictly above the lower one. Progress does not decrease, while buffer use can recover. Equality enters the higher band. Never invent thresholds, buffer, or progress. ${presentationInstruction("that names the work or rollout")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 12},
    buffer: {"type": "integer", "minimum": 1, "maximum": 1000},
    thresholds: {
      "type": "array",
      "minItems": 2,
      "maxItems": 2,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": [
          "label",
          "startPercent",
          "endPercent"
        ],
        "properties": {
          "label": {
            "type": "string",
            "minLength": 1,
            "maxLength": 20
          },
          "startPercent": {
            "type": "number",
            "minimum": 0,
            "maximum": 200,
            "description": "Supplied buffer usage threshold at 0% work completion. Enter percent points: 1 represents 1%."
          },
          "endPercent": {
            "type": "number",
            "minimum": 0,
            "maximum": 200,
            "description": "Supplied buffer usage threshold at 100% work completion. Enter percent points: 1 represents 1%."
          }
        }
      }
    },
    checkpoints: {
      "type": "array",
      "minItems": 4,
      "maxItems": 7,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "label": {
            "type": "string",
            "minLength": 1,
            "maxLength": 20
          },
          "progressPercent": {
            "type": "number",
            "minimum": 0,
            "maximum": 100,
            "description": "Exact supplied completion in percent points for this checkpoint. 1 represents 1%. Copy explicit zero and repeated values."
          },
          "bufferUsed": {
            "type": "integer",
            "minimum": 0,
            "maximum": 4000
          }
        },
        "required": [
          "label",
          "progressPercent",
          "bufferUsed"
        ]
      }
    },
  },
  required: ["unit","buffer","thresholds","checkpoints"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const unit = requiredText(input.unit, "unit", { max: fields.unit.maxLength });
  const buffer = requiredNumber(input.buffer, "buffer", { min: fields.buffer.minimum, max: fields.buffer.maximum, integer: true });
  const boundaries = fields.thresholds.items.properties;
  const thresholds = requireList(input.thresholds, "thresholds", { min: 2, max: 2 }).map((entry, i) => {
    const field = "thresholds[" + i + "]";
    requireKnownFields(entry, field, boundaries);
    return {
      label: requiredText(entry.label, field + ".label", { max: boundaries.label.maxLength }),
      startPercent: requiredNumber(entry.startPercent, field + ".startPercent", { min: boundaries.startPercent.minimum, max: boundaries.startPercent.maximum }),
      endPercent: requiredNumber(entry.endPercent, field + ".endPercent", { min: boundaries.endPercent.minimum, max: boundaries.endPercent.maximum }),
    };
  });
  requireDistinctText(thresholds.map(({ label }) => label), "threshold labels");
  if (thresholds[1].startPercent <= thresholds[0].startPercent || thresholds[1].endPercent <= thresholds[0].endPercent) throw new TypeError("Policy thresholds must stay in increasing order");
  const schema = fields.checkpoints.items.properties;
  const checkpoints = requireList(input.checkpoints, "checkpoints", { min: fields.checkpoints.minItems, max: fields.checkpoints.maxItems }).map((entry, i) => {
    const field = "checkpoints[" + i + "]";
    requireKnownFields(entry, field, schema);
    return {
      label: requiredText(entry.label, field + ".label", { max: schema.label.maxLength }),
      progressPercent: requiredNumber(entry.progressPercent, field + ".progressPercent", { min: schema.progressPercent.minimum, max: schema.progressPercent.maximum }),
      bufferUsed: requiredNumber(entry.bufferUsed, field + ".bufferUsed", { min: schema.bufferUsed.minimum, max: Math.min(schema.bufferUsed.maximum, buffer * 4), integer: true }),
    };
  });
  if (checkpoints.some(({ progressPercent }, i) => i && progressPercent < checkpoints[i - 1].progressPercent)) throw new TypeError("The supplied completion percentages must not go backward");
  requireDistinctText(checkpoints.map(({ label }) => label), "checkpoint labels");
  return { ...presentationText(input), unit, buffer, thresholds, checkpoints };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutProjectBuffer(parameters, measureText, options, localize);
  return { body: React.createElement(ProjectBufferBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
