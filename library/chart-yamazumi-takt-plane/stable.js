import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES, DESIGN_STYLE_OPTIONS, presentationInstruction, presentationText, requireChoice, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredExactText, requiredText,
} from "svgdiagram-ai/kit";
import { TASK_KINDS, YamazumiBody, layoutYamazumi } from "./chart-yamazumi-takt-plane.jsx";

export const id = "chart-yamazumi-takt-plane";
const LIMITS = Object.freeze({ stages: [3, 6], stageLength: 20, tasks: [3, 30], tasksPerStage: [1, 6], taskLength: 22, targetLabel: 16, suffix: 6 });
const KINDS = Object.keys(TASK_KINDS);

export const systemInstruction = `Show an operator balance chart (Yamazumi): three to six stations, teams or people of one process, each drawn as a column of stacked blocks, one block per task element in the order the work is done, every block's height exactly proportional to its duration on one common scale, crossed by a translucent plane at the exact height of the supplied target cycle time (takt time). Columns over the target are flagged by how far they exceed it and the longest as the bottleneck; columns under it show the remaining gap. Suits assembly line balancing, hospital admission steps per role, warehouse pick-pack-ship stations, software release stages against a sprint cadence or call-centre steps per agent role. Give stages in process order, each a distinct name of 1–${LIMITS.stageLength} characters. Give tasks as one flat list: each names its stage exactly as written in stages, a label of 1–${LIMITS.taskLength} characters, a kind (value for value-adding work, required for necessary non-value-adding work such as inspection or setup, waste for waiting, walking, searching or rework) and a duration greater than zero; give each stage's tasks in the order they are done, ${LIMITS.tasksPerStage[0]}–${LIMITS.tasksPerStage[1]} per stage. target is the supplied takt or target cycle time on the same unit, targetLabel names it in 1–${LIMITS.targetLabel} characters, such as Takt time, and suffix is the common time unit in 1–${LIMITS.suffix} characters, such as s or min. Keep the supplied order and values exactly; never invent durations, kinds, tasks or the target, and never sort or round. ${presentationInstruction("that names the process being balanced")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    target: { type: "number", exclusiveMinimum: 0 },
    targetLabel: { type: "string", minLength: 1, maxLength: LIMITS.targetLabel },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    stages: { type: "array", minItems: LIMITS.stages[0], maxItems: LIMITS.stages[1], items: { type: "string", minLength: 1, maxLength: LIMITS.stageLength } },
    tasks: {
      type: "array",
      minItems: LIMITS.tasks[0],
      maxItems: LIMITS.tasks[1],
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          stage: { type: "string", minLength: 1, maxLength: LIMITS.stageLength },
          label: { type: "string", minLength: 1, maxLength: LIMITS.taskLength },
          kind: { type: "string", enum: KINDS },
          duration: { type: "number", exclusiveMinimum: 0 },
        },
        required: ["stage", "label", "kind", "duration"],
      },
    },
  },
  required: ["target", "targetLabel", "suffix", "stages", "tasks"],
};

export const options = Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

const positive = (value, field) => {
  if (!Number.isFinite(value) || value <= 0) throw new TypeError(`${field} must be a finite number greater than zero`);
  return value;
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { min: LIMITS.stages[0], max: LIMITS.stages[1], noun: "stages" })
    .map((stage, index) => requiredExactText(stage, `stages[${index}]`, { max: LIMITS.stageLength }));
  requireDistinctText(stages, "stages");
  const tasks = requireList(value.tasks, "tasks", { min: LIMITS.tasks[0], max: LIMITS.tasks[1], noun: "tasks" }).map((task, index) => {
    const field = `tasks[${index}]`;
    requireKnownFields(task, field, responseSchema.properties.tasks.items.properties);
    const stage = requiredExactText(task.stage, `${field}.stage`, { max: LIMITS.stageLength });
    if (!stages.includes(stage)) throw new TypeError(`${field}.stage must name one of the stages exactly; "${stage}" is not listed`);
    return {
      stage,
      label: requiredText(task.label, `${field}.label`, { max: LIMITS.taskLength }),
      kind: requireChoice(task.kind, `${field}.kind`, KINDS),
      duration: positive(task.duration, `${field}.duration`),
    };
  });
  stages.forEach((stage) => {
    const count = tasks.filter((task) => task.stage === stage).length;
    if (count < LIMITS.tasksPerStage[0] || count > LIMITS.tasksPerStage[1]) throw new TypeError(`Stage "${stage}" must have ${LIMITS.tasksPerStage[0]}–${LIMITS.tasksPerStage[1]} tasks; it has ${count}`);
  });
  return {
    ...presentationText(value),
    target: positive(value.target, "target"),
    targetLabel: requiredText(value.targetLabel, "targetLabel", { max: LIMITS.targetLabel }),
    suffix: requiredText(value.suffix, "suffix", { max: LIMITS.suffix }),
    stages,
    tasks,
  };
}

export function render({ title, subtext, ...chart }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutYamazumi(chart, measureText, options, localize);
  return { body: React.createElement(YamazumiBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
