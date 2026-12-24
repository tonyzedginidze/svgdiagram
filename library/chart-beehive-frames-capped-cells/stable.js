import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { BeehiveFramesBody, layoutBeehiveFrames } from "./chart-beehive-frames-capped-cells.jsx";

export const id = "chart-beehive-frames-capped-cells";

const LIMITS = Object.freeze({ min: 3, max: 6, label: 24, averageLabel: 24, load: 100 });

export const systemInstruction = `Show an open hive box with one honeycomb frame per item lifted out above it, the first item's frame highest. Each frame holds one hundred hexagonal cells, and its supplied load, a whole percentage of that item's own capacity, caps that many cells with honey, filled row by row from the top. The box front shows the derived unweighted average. Use for how busy several teams or resources are against their own capacity: team utilization in a quarter, booked hours per consultant, warehouse bays in use per site, sprint capacity committed per squad.
Give frames, ${LIMITS.min} to ${LIMITS.max} in the request's order, each with label (1 to ${LIMITS.label} characters) and loadPercent, the supplied load as a whole percentage of that item's own capacity from 0 to ${LIMITS.load}, where 100 means exactly at capacity; and averageLabel (1 to ${LIMITS.averageLabel} characters), the heading of the derived average, such as Average team load. Use only supplied percentages; never invent, estimate or round them.
${presentationInstruction("that names whose capacity is shown")}`;

const frameProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "Name of the team or resource." },
  loadPercent: { type: "number", minimum: 0, maximum: LIMITS.load, description: "Supplied load as a whole percentage of the item's own capacity; 74 caps 74 of the frame's 100 cells." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    averageLabel: { type: "string", minLength: 1, maxLength: LIMITS.averageLabel, description: "Heading of the derived unweighted average load." },
    frames: {
      type: "array",
      minItems: LIMITS.min,
      maxItems: LIMITS.max,
      description: "Hive frames in the request's order, the first drawn highest.",
      items: { type: "object", additionalProperties: false, properties: frameProperties, required: ["label", "loadPercent"] },
    },
  },
  required: ["averageLabel", "frames"],
};

export const options = Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validFrame(frame, index) {
  const field = `frames[${index}]`;
  requireKnownFields(requireObject(frame, field), field, frameProperties);
  return {
    label: requiredText(frame.label, `${field}.label`, { max: LIMITS.label }),
    loadPercent: requiredNumber(frame.loadPercent, `${field}.loadPercent`, { min: 0, max: LIMITS.load, integer: true }),
  };
}

export function validate(value) {
  requireKnownFields(requireObject(value, "parameters"), "parameters", responseSchema.properties);
  const frames = requireList(value.frames, "frames", { min: LIMITS.min, max: LIMITS.max, noun: "frames" }).map(validFrame);
  requireDistinctText(frames.map((frame) => frame.label), "frame labels");
  return { ...presentationText(value), averageLabel: requiredText(value.averageLabel, "averageLabel", { max: LIMITS.averageLabel }), frames };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBeehiveFrames(parameters, measureText, options, localize);
  return { body: React.createElement(BeehiveFramesBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
