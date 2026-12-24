import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  LINE_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  STATUS_TONE_IDS,
  optionalText,
  presentationInstruction,
  presentationText,
  requireChoice,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredExactText,
  requiredNumber,
  requiredText,
  optionalUnit,
} from "svgdiagram-ai/kit";
import { OkrTreeBody, layoutOkrTree } from "./tree-objectives-key-results-progress-rows.jsx";

export const id = "tree-objectives-key-results-progress-rows";

const LIMIT = Object.freeze({ goal: 64, title: 48, label: 48, prefix: 3, suffix: 12, status: 16, objectives: [2, 4], perObjective: [2, 4], keyResults: [4, 16] });

export const systemInstruction = `Show an OKR scorecard tree: an optional overarching goal, two to four objectives, and two to four measurable key results under each objective, such as a team's quarterly OKRs, a department's annual goals with their measures, or a program's outcomes and the metrics that track them.
Give goal (optional, up to ${LIMIT.goal} characters) only when the request states one overarching goal or mission above its objectives, such as Become the default scheduling tool for small clinics; a team, period or topic is the title, not a goal, and a summary of the objectives is not a goal either. Give objectives as two to four items, each with a distinct title of up to ${LIMIT.title} characters. Give keyResults as four to sixteen items in display order, two to four per objective, each with group (the exact title of its objective), label (up to ${LIMIT.label} characters, what is measured), start (the baseline), value (the current measurement), and target (the goal for the period), all numbers in the same unit, with target different from start; a target below start means the measure should fall. A figure the request gives as now or currently is value, not start. The diagram derives each progress percentage from these three numbers. Use 0 as start only for a measure that counts up from nothing in the period, such as accounts signed or features shipped. Keep each key result's unit as the request gives it: a prefix (up to ${LIMIT.prefix} characters, such as $) only for a currency, and a suffix (up to ${LIMIT.suffix} characters) such as % for a percentage or a unit such as hours, days, tickets or points.
When the request says how a key result stands, give its status, the words for that standing (up to ${LIMIT.status} characters, such as On track, At risk or Done), and its tone: positive (on track, done), warning (at risk), negative (off track, blocked) or neutral (not started, paused). Use only numbers and statuses the request gives; never invent a measurement, baseline, target or status. ${presentationInstruction("that names the team or period")}`;

const keyResultProperties = {
  group: { type: "string", minLength: 1, maxLength: LIMIT.title },
  label: { type: "string", minLength: 1, maxLength: LIMIT.label },
  start: { type: "number" },
  value: { type: "number" },
  target: { type: "number" },
  status: { type: "string", minLength: 1, maxLength: LIMIT.status },
  tone: { type: "string", enum: STATUS_TONE_IDS },
  prefix: { type: "string", minLength: 1, maxLength: LIMIT.prefix },
  suffix: { type: "string", minLength: 1, maxLength: LIMIT.suffix },
};
const objectiveProperties = { title: { type: "string", minLength: 1, maxLength: LIMIT.title } };

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    goal: { type: "string", minLength: 1, maxLength: LIMIT.goal },
    objectives: {
      type: "array", minItems: LIMIT.objectives[0], maxItems: LIMIT.objectives[1],
      items: { type: "object", properties: objectiveProperties, required: ["title"], additionalProperties: false },
    },
    keyResults: {
      type: "array", minItems: LIMIT.keyResults[0], maxItems: LIMIT.keyResults[1],
      items: {
        type: "object", properties: keyResultProperties, required: ["group", "label", "start", "value", "target"], additionalProperties: false,
        // A status and its tone come together or not at all.
        anyOf: [{ not: { anyOf: [{ required: ["status"] }, { required: ["tone"] }] } }, { required: ["status", "tone"] }],
      },
    },
  },
  required: ["objectives", "keyResults"],
};

// Rows read left to right like a table, and the goal and objective badges share one size so their column stays aligned;
// centered alignment and icon size change nothing here.
const { iconSize, alignment, ...cardStyles } = DESIGN_STYLE_OPTIONS;
export const options = {
  ...cardStyles,
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validKeyResult(result, index, titles) {
  const field = `keyResults[${index}]`;
  requireKnownFields(result, field, keyResultProperties);
  const start = requiredNumber(result.start, `${field}.start`), target = requiredNumber(result.target, `${field}.target`);
  if (start === target) throw new TypeError(`${field}.target must differ from start, or progress has no direction`);
  const prefix = optionalUnit(result.prefix, `${field}.prefix`, { max: LIMIT.prefix });
  const suffix = optionalUnit(result.suffix, `${field}.suffix`, { max: LIMIT.suffix });
  const status = optionalText(result.status, `${field}.status`, { max: LIMIT.status });
  return {
    group: requireChoice(requiredExactText(result.group, `${field}.group`, { max: LIMIT.title }), `${field}.group`, titles),
    label: requiredText(result.label, `${field}.label`, { max: LIMIT.label }),
    start, value: requiredNumber(result.value, `${field}.value`), target,
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
    ...(status !== undefined && { status, tone: requireChoice(result.tone, `${field}.tone`, STATUS_TONE_IDS) }),
  };
}

// Names every key result whose status and tone are not given together, so one repair can fix them all.
function requirePairedStatus(keyResults) {
  const unpaired = keyResults
    .map((result, index) => ({ result: requireObject(result, `keyResults[${index}]`), field: `keyResults[${index}]` }))
    .filter(({ result }) => (result.status === undefined) !== (result.tone === undefined))
    .map(({ field }) => field);
  if (unpaired.length) throw new TypeError(`${unpaired.join(", ")} need status (the pill text the request states, such as At risk) and tone together, or neither`);
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.objectives, "objectives", { min: LIMIT.objectives[0], max: LIMIT.objectives[1], noun: "objectives" });
  requireList(value.keyResults, "keyResults", { min: LIMIT.keyResults[0], max: LIMIT.keyResults[1], noun: "key results" });
  const goal = optionalText(value.goal, "goal", { max: LIMIT.goal });
  const objectives = value.objectives.map((objective, index) => {
    requireKnownFields(objective, `objectives[${index}]`, objectiveProperties);
    return { title: requiredText(objective.title, `objectives[${index}].title`, { max: LIMIT.title }) };
  });
  const titles = objectives.map(objective => objective.title);
  requireDistinctText(titles, "objectives[].title");
  requirePairedStatus(value.keyResults);
  const keyResults = value.keyResults.map((result, index) => validKeyResult(result, index, titles));
  for (const title of titles) {
    const count = keyResults.filter(result => result.group === title).length;
    if (count < LIMIT.perObjective[0] || count > LIMIT.perObjective[1]) throw new TypeError(`objective "${title}" needs ${LIMIT.perObjective[0]}–${LIMIT.perObjective[1]} key results, not ${count}`);
  }
  return { ...presentationText(value), ...(goal !== undefined && { goal }), objectives, keyResults };
}

export function render({ title, subtext, ...okrs }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutOkrTree(okrs, measureText, options, localize);
  return {
    body: React.createElement(OkrTreeBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
