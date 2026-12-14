import React from "react";
import {
  STABLE_RESPONSE_PROPERTIES,
  presentationText,
  presentationInstruction,
  requireKnownFields,
  requireList,
  requiredText,
  requiredExactText,
  requireDistinctText,
} from "svgdiagram-ai/kit";
import {
  layoutDiagram,
  DiagramBody,
} from "./process-option-corridor-selected-path-boundaries.jsx";
export const id = "process-option-corridor-selected-path-boundaries";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const identity = text(24);
export const systemInstruction =
  "Show three to five successive stages as a corridor of explicitly available choices with one supplied flagged choice at each stage. Each stage has internal id up to 24 characters and name up to 22. Give three to sixteen flat nodes, each with internal id up to 24 characters, stage referencing an exact supplied stage id, label up to 26 characters and boolean flagged. Every stage owns one to four nodes and exactly one flagged node. flagLabel up to 26 characters explains that the highlighted route is a proposed choice, not confirmed execution. Footnote up to 90 characters explains that corridor height follows the number of supplied available choices, not probability or effort. Node labels need not repeat between stages. Never infer transitions between unflagged choices or invent availability. " +
  presentationInstruction("that names the staged choice");
const stageProperties = { id: identity, name: text(22) },
  nodeProperties = {
    id: identity,
    stage: identity,
    label: text(26),
    flagged: { type: "boolean" },
  };
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    flagLabel: text(26),
    footnote: text(90),
    stages: {
      type: "array",
      minItems: 3,
      maxItems: 5,
      items: {
        type: "object",
        additionalProperties: false,
        properties: stageProperties,
        required: ["id", "name"],
      },
    },
    nodes: {
      type: "array",
      minItems: 3,
      maxItems: 16,
      items: {
        type: "object",
        additionalProperties: false,
        properties: nodeProperties,
        required: ["id", "stage", "label", "flagged"],
      },
    },
  },
  required: ["flagLabel", "footnote", "stages", "nodes"],
};
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", {
    min: 3,
    max: 5,
    noun: "stages",
  }).map((s, i) => {
    requireKnownFields(s, `stages[${i}]`, stageProperties);
    return {
      id: requiredExactText(s.id, `stages[${i}].id`, { max: 24 }),
      name: requiredText(s.name, `stages[${i}].name`, { max: 22 }),
    };
  });
  if (new Set(stages.map((s) => s.id)).size !== stages.length)
    throw new TypeError("Stage identities must be distinct");
  requireDistinctText(
    stages.map((s) => s.name),
    "Stage names",
  );
  const nodes = requireList(value.nodes, "nodes", {
    min: 3,
    max: 16,
    noun: "nodes",
  }).map((n, i) => {
    requireKnownFields(n, `nodes[${i}]`, nodeProperties);
    const stage = requiredExactText(n.stage, `nodes[${i}].stage`, { max: 24 });
    if (!stages.some((s) => s.id === stage))
      throw new TypeError(
        "Node stage must reference an exact supplied identity",
      );
    if (typeof n.flagged !== "boolean")
      throw new TypeError("Node flagged must be a boolean");
    return {
      id: requiredExactText(n.id, `nodes[${i}].id`, { max: 24 }),
      stage,
      label: requiredText(n.label, `nodes[${i}].label`, { max: 26 }),
      flagged: n.flagged,
    };
  });
  if (new Set(nodes.map((n) => n.id)).size !== nodes.length)
    throw new TypeError("Node identities must be distinct");
  for (const stage of stages) {
    const list = nodes.filter((n) => n.stage === stage.id);
    if (
      list.length < 1 ||
      list.length > 4 ||
      list.filter((n) => n.flagged).length !== 1
    )
      throw new TypeError(
        "Every stage needs one to four nodes and exactly one flagged choice",
      );
    requireDistinctText(
      list.map((n) => n.label),
      "Stage choices",
    );
  }
  return {
    ...presentationText(value),
    flagLabel: requiredText(value.flagLabel, "flagLabel", { max: 26 }),
    footnote: requiredText(value.footnote, "footnote", { max: 90 }),
    stages,
    nodes,
  };
}
export function render(parameters, { measureText }) {
  const layout = layoutDiagram(parameters, measureText);
  return {
    body: React.createElement(DiagramBody, { layout }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}
export default { id, systemInstruction, responseSchema, validate, render };
