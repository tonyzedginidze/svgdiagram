import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { SteppingStonesBody, layoutSteppingStones, stoneRadii } from "./roadmap-stepping-stones-crossing.jsx";

export const id = "roadmap-stepping-stones-crossing";

const LIMITS = Object.freeze({
  milestones: { min: 3, max: 6 }, bank: 28, label: 26, timeUnit: 12, valueLabel: 20, state: 14, flagLabel: 20, prefix: 3, suffix: 12, deadline: 120,
});

export const systemInstruction = `Show a plan crossing from a current state to a goal as stepping stones across a river: the near bank is where things stand now, the far bank the goal at its deadline, and each milestone a stone whose top area shows its value and whose position across the river shows when it falls, so the gaps between stones are the time jumps. It suits a market entry, a platform migration, a fundraising path, a certification programme or a hiring plan, with each milestone's confidence, funding secured or readiness. Give startLabel (1–${LIMITS.bank} characters) naming the current state and endLabel (1–${LIMITS.bank} characters) naming the goal. Give timeUnit (1–${LIMITS.timeUnit} characters), the singular name of the common time unit shown before each elapsed time, such as Month or Week, and deadline, the whole number of those units from now until the goal is due (1–${LIMITS.deadline}). Give valueLabel (1–${LIMITS.valueLabel} characters) naming what the values measure, such as Confidence or Funding secured, and optional prefix (1–${LIMITS.prefix} characters, a currency marker) and suffix (1–${LIMITS.suffix} characters, such as % or k) only when the request states them. Give doneLabel and pendingLabel (1–${LIMITS.state} characters each) naming the reached and not yet reached states in the request's terms, such as Reached and Ahead. Give ${LIMITS.milestones.min} to ${LIMITS.milestones.max} milestones in time order, each with a label of 1–${LIMITS.label} characters, time (the elapsed units from now, above zero, below the deadline and increasing), value (above zero, in the common unit), checked (true when the request says the milestone is reached, false when it is still ahead; reached milestones come before every one still ahead), and flagged: true only on milestones the request marks as weak or at risk, with flagLabel (1–${LIMITS.flagLabel} characters) naming what the flag means whenever any milestone is flagged. Milestones too close in time to stand apart are rejected. Never invent times, values, reached states or flags: every number and state comes from the request. ${presentationInstruction("that names the crossing and its goal")}`;

const milestoneProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  time: { type: "number", exclusiveMinimum: 0 },
  value: { type: "number", exclusiveMinimum: 0 },
  checked: { type: "boolean" },
  flagged: { type: "boolean" },
};

const text = (max) => ({ type: "string", minLength: 1, maxLength: max });

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    startLabel: text(LIMITS.bank),
    endLabel: text(LIMITS.bank),
    timeUnit: text(LIMITS.timeUnit),
    deadline: { type: "integer", minimum: 1, maximum: LIMITS.deadline },
    valueLabel: text(LIMITS.valueLabel),
    prefix: text(LIMITS.prefix),
    suffix: text(LIMITS.suffix),
    doneLabel: text(LIMITS.state),
    pendingLabel: text(LIMITS.state),
    flagLabel: text(LIMITS.flagLabel),
    milestones: {
      type: "array",
      minItems: LIMITS.milestones.min,
      maxItems: LIMITS.milestones.max,
      items: { type: "object", additionalProperties: false, properties: milestoneProperties, required: ["label", "time", "value", "checked"] },
    },
  },
  required: ["startLabel", "endLabel", "timeUnit", "deadline", "valueLabel", "doneLabel", "pendingLabel", "milestones"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validMilestone(milestone, index, deadline) {
  const field = `milestones[${index}]`;
  requireObject(milestone, field);
  requireKnownFields(milestone, field, milestoneProperties);
  const time = requiredNumber(milestone.time, `${field}.time`);
  if (time <= 0 || time >= deadline) throw new TypeError(`${field}.time must be above zero and below the deadline (${deadline})`);
  const value = requiredNumber(milestone.value, `${field}.value`);
  if (value <= 0) throw new TypeError(`${field}.value must be above zero`);
  if (typeof milestone.checked !== "boolean") throw new TypeError(`${field}.checked must be true or false`);
  if (milestone.flagged !== undefined && typeof milestone.flagged !== "boolean") throw new TypeError(`${field}.flagged must be true or false when given`);
  return {
    label: requiredText(milestone.label, `${field}.label`, { max: LIMITS.label }), time, value, checked: milestone.checked,
    ...(milestone.flagged !== undefined && { flagged: milestone.flagged }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const deadline = requiredNumber(value.deadline, "deadline");
  if (!Number.isInteger(deadline) || deadline < 1 || deadline > LIMITS.deadline) throw new TypeError(`deadline must be a whole number from 1 to ${LIMITS.deadline}`);
  const milestones = requireList(value.milestones, "milestones", { ...LIMITS.milestones, noun: "milestones" }).map((milestone, index) => validMilestone(milestone, index, deadline));
  milestones.slice(1).forEach((milestone, index) => {
    if (milestone.time <= milestones[index].time) throw new TypeError(`milestones[${index + 1}].time must come after the milestone before it`);
  });
  const firstAhead = milestones.findIndex((milestone) => !milestone.checked);
  const lateReached = firstAhead < 0 ? -1 : milestones.findIndex((milestone, index) => index > firstAhead && milestone.checked);
  if (lateReached >= 0) throw new TypeError(`milestones[${lateReached}] is reached after a milestone still ahead; reached milestones come first`);
  const flagged = milestones.some((milestone) => milestone.flagged);
  const flagLabel = optionalText(value.flagLabel, "flagLabel", { max: LIMITS.flagLabel });
  if (flagged && flagLabel === undefined) throw new TypeError("flagLabel is required when a milestone is flagged");
  if (!flagged && flagLabel !== undefined) throw new TypeError("flagLabel is given only when a milestone is flagged");
  const crowded = stoneRadii(milestones, deadline).crowded;
  if (crowded >= 0) throw new TypeError(`milestones[${crowded}] is too close in time to its neighbor, or too small beside the largest value, to draw a visible stone`);
  const fields = {};
  for (const key of ["prefix", "suffix"]) {
    const unit = optionalText(value[key], key, { max: LIMITS[key] });
    if (unit !== undefined) fields[key] = unit;
  }
  return {
    ...presentationText(value),
    startLabel: requiredText(value.startLabel, "startLabel", { max: LIMITS.bank }),
    endLabel: requiredText(value.endLabel, "endLabel", { max: LIMITS.bank }),
    timeUnit: requiredText(value.timeUnit, "timeUnit", { max: LIMITS.timeUnit }),
    deadline,
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    ...fields,
    doneLabel: requiredText(value.doneLabel, "doneLabel", { max: LIMITS.state }),
    pendingLabel: requiredText(value.pendingLabel, "pendingLabel", { max: LIMITS.state }),
    ...(flagLabel !== undefined && { flagLabel }),
    milestones,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSteppingStones(parameters, measureText, options, localize);
  return { body: React.createElement(SteppingStonesBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
