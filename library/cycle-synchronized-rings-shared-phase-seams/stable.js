import React from "react";
import {
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireKnownFields,
  requireList,
  requiredText,
  requireDistinctText,
  requireIndex,
} from "svgdiagram-ai/kit";
import {
  Body,
  layoutDiagram,
} from "./cycle-synchronized-rings-shared-phase-seams.jsx";
export const id = "cycle-synchronized-rings-shared-phase-seams";
export const systemInstruction =
  "Supply center up to 24 characters, exactly two distinct track names up to 22, and three to five distinct ordered shared phase names up to 18. Supply exactly one cell for each track and phase: row is zero-based track index, column is zero-based phase index, label up to 24. Both tracks recur clockwise in supplied phase order. Preserve exact activity ownership; do not imply durations, quantities or a dependency between aligned activities." +
  " " +
  presentationInstruction("that names the subject");
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    center: { type: "string", minLength: 1, maxLength: 24 },
    tracks: {
      type: "array",
      minItems: 2,
      maxItems: 2,
      items: {
        type: "object",
        additionalProperties: false,
        properties: { name: { type: "string", minLength: 1, maxLength: 22 } },
        required: ["name"],
      },
    },
    phases: {
      type: "array",
      minItems: 3,
      maxItems: 5,
      items: {
        type: "object",
        additionalProperties: false,
        properties: { name: { type: "string", minLength: 1, maxLength: 18 } },
        required: ["name"],
      },
    },
    cells: {
      type: "array",
      minItems: 6,
      maxItems: 10,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          row: { type: "integer", minimum: 0, maximum: 1 },
          column: { type: "integer", minimum: 0, maximum: 4 },
          label: { type: "string", minLength: 1, maxLength: 24 },
        },
        required: ["row", "column", "label"],
      },
    },
  },
  required: ["center", "tracks", "phases", "cells"],
};
responseSchema.properties = {
  ...STABLE_RESPONSE_PROPERTIES,
  ...responseSchema.properties,
};
export const options = {
  ...Object.fromEntries(
    ["typography", "spacing", "colors", "palette"].map((key) => [
      key,
      DESIGN_STYLE_OPTIONS[key],
    ]),
  ),
  accent: { type: "color", label: "Accent", optional: true },
};
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const center = requiredText(value.center, "center", { max: 24 });
  const tracks = requireList(value.tracks, "tracks", {
    min: 2,
    max: 2,
    noun: "cyclic tracks",
  }).map((v, i) => {
    requireKnownFields(v, `tracks[${i}]`, { name: true });
    return { name: requiredText(v.name, `tracks[${i}].name`, { max: 22 }) };
  });
  const phases = requireList(value.phases, "phases", {
    min: 3,
    max: 5,
    noun: "shared phases",
  }).map((v, i) => {
    requireKnownFields(v, `phases[${i}]`, { name: true });
    return { name: requiredText(v.name, `phases[${i}].name`, { max: 18 }) };
  });
  requireDistinctText(
    tracks.map((v) => v.name),
    "track names",
  );
  requireDistinctText(
    phases.map((v) => v.name),
    "phase names",
  );
  const cells = requireList(value.cells, "cells", {
    min: phases.length * 2,
    max: phases.length * 2,
    noun: "exact track-phase activities",
  }).map((v, i) => {
    requireKnownFields(v, `cells[${i}]`, {
      row: true,
      column: true,
      label: true,
    });
    return {
      row: requireIndex(v.row, `cells[${i}].row`, 2),
      column: requireIndex(v.column, `cells[${i}].column`, phases.length),
      label: requiredText(v.label, `cells[${i}].label`, { max: 24 }),
    };
  });
  if (new Set(cells.map((v) => `${v.row}:${v.column}`)).size !== cells.length)
    throw new TypeError(
      "Each track and phase intersection needs exactly one activity",
    );
  return { ...presentationText(value), center, tracks, phases, cells };
}
export function render(parameters, { measureText, options }) {
  const layout = layoutDiagram(parameters, measureText, options);
  return {
    body: React.createElement(Body, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}
export default {
  id,
  systemInstruction,
  responseSchema,
  options,
  validate,
  render,
};
