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
} from "./process-paired-work-helix-shared-phase-fields.jsx";
export const id = "process-paired-work-helix-shared-phase-fields";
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
const trackProperties = { id: text(20), title: text(24) };
const stageProperties = { id: text(20), title: text(24) };
const taskProperties = { group: text(20), stage: text(20), title: text(36) };
const properties = {
  tracks: list(object(trackProperties), 2, 2),
  stages: list(object(stageProperties), 3, 5),
  tasks: list(object(taskProperties), 6, 10),
};
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...properties },
  required: Object.keys(properties),
};
export const options = {
  ...Object.fromEntries(
    [
      "cardShape",
      "cardFill",
      "borderWeight",
      "finish",
      "typography",
      "palette",
    ].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]),
  ),
};
export const systemInstruction = `Show exactly two continuous named work streams across three to five shared phases. Tracks have distinct opaque id up to 20 and title up to 24. Stages have distinct opaque id up to 20 and title up to 24 in supplied order. Give exactly one task for every stream and phase combination, six to ten total, each with group exactly naming its stream id, stage exactly naming its phase id and title up to 36. Preserve both work items at every phase; crossing strands do not transfer ownership, imply sequential handoff or measured simultaneity. Never invent dates, amounts, evidence, commitments or successful outcomes. Preserve source identities, membership and supplied order. Identify fictional examples in subtext. ${presentationInstruction("that names the relationship")}`;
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
  requireList(value.tracks, "tracks", { min: 2, max: 2, noun: "streams" });
  const tracks = value.tracks.map((r, i) =>
    record(r, `tracks[${i}]`, trackProperties),
  );
  if (tracks[0].id === tracks[1].id)
    throw new TypeError("Stream ids must differ");
  requireList(value.stages, "stages", {
    min: 3,
    max: 5,
    noun: "shared phases",
  });
  const stages = value.stages.map((r, i) =>
    record(r, `stages[${i}]`, stageProperties),
  );
  if (new Set(stages.map((s) => s.id)).size !== stages.length)
    throw new TypeError("Phase ids must differ");
  requireList(value.tasks, "tasks", {
    min: stages.length * 2,
    max: stages.length * 2,
    noun: "phase-owned work items",
  });
  const tasks = value.tasks.map((r, i) =>
    record(r, `tasks[${i}]`, taskProperties),
  );
  if (
    tasks.some(
      (w) =>
        !tracks.some((t) => t.id === w.group) ||
        !stages.some((s) => s.id === w.stage),
    )
  )
    throw new TypeError(
      "Every work item requires exact stream and phase references",
    );
  for (const s of stages)
    for (const t of tracks)
      if (
        tasks.filter((w) => w.group === t.id && w.stage === s.id).length !== 1
      )
        throw new TypeError(
          "Each shared phase requires exactly one work item from each stream",
        );
  return { ...presentationText(value), tracks, stages, tasks };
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
