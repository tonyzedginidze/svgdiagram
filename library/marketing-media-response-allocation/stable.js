import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { MediaAllocationBody, layoutMediaAllocation } from "./marketing-media-response-allocation.jsx";

export const id = "marketing-media-response-allocation";
const channelsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 20},
  spend: {"type": "number", "minimum": 0, "maximum": 10000000.0},
  ceiling: {"type": "number", "minimum": 0.01, "maximum": 1000000000.0},
  responseScale: {"type": "number", "minimum": 0.01, "maximum": 10000000.0},
};
export const systemInstruction = `Show fitted response curves with current and modeled allocations of one fixed budget. Use for media channels, outreach programs or similar independent investments with freely transferable spend. Supply one common spend unit up to 10 characters and a shared outcomeLabel up to 22 characters. Give 2 to 5 channels, each with a distinct label up to 20 characters, current spend from 0 to 10000000, a fitted ceiling from 0.01 to 1000000000, and a fitted responseScale from 0.01 to 10000000 in the spend unit. At least one channel has positive spend. Response equals ceiling times one minus exp(negative spend divided by responseScale). Never invent spend or fitted parameters. ${presentationInstruction("that names the allocation and its modeled response")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 10},
    outcomeLabel: { type: "string", minLength: 1, maxLength: 22 },
    channels: { type: "array", minItems: 2, maxItems: 5, items: { type: "object", additionalProperties: false, properties: channelsFields, required: Object.keys(channelsFields) } },
  },
  required: ["unit", "outcomeLabel", "channels"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const unit = requiredText(input.unit, "unit", { max: fields.unit.maxLength });
  const outcomeLabel = requiredText(input.outcomeLabel, "outcomeLabel", { max: fields.outcomeLabel.maxLength });
  const channels = requireList(input.channels, "channels", { min: fields.channels.minItems, max: fields.channels.maxItems, noun: "channels" }).map((item, i) => {
    const field = `channels[${i}]`;
    requireKnownFields(item, field, channelsFields);
    return {
      label: requiredText(item.label, field + ".label", { max: channelsFields.label.maxLength }),
      ...Object.fromEntries(["spend", "ceiling", "responseScale"].map((key) => [key, requiredNumber(item[key], field + "." + key, {
        min: channelsFields[key].minimum, max: channelsFields[key].maximum,
      })])),
    };
  });
  requireDistinctText(channels.map(({ label }) => label), "channel labels");

  if (!channels.some(({ spend }) => spend > 0)) throw new TypeError("The total channel budget must be positive");
  return { ...presentationText(input), unit, outcomeLabel, channels };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutMediaAllocation(parameters, measureText, options, localize);
  return { body: React.createElement(MediaAllocationBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
