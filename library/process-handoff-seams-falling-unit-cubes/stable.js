import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { HandoffSeamsBody, layoutHandoffSeams } from "./process-handoff-seams-falling-unit-cubes.jsx";

export const id = "process-handoff-seams-falling-unit-cubes";

// Cubes: the starting total is at most cubes.total; each handoff's pile at most cubes.pile, so the seams stay below the platforms.
const LIMITS = Object.freeze({ stages: [3, 5], title: 22, label: 24, unit: 16, markValue: 1e9, cubes: { total: 45, pile: 24 } });

export const systemInstruction = `Show items handed from stage to stage and lost at each handoff, as three to five stage pedestals in a row with an open seam between each pair: unit cubes stacked on each pedestal stand for the items that stage handles, and the items lost at each handoff lie piled on the floor inside the seam they fell through. Use it for marketing leads lost on the way to sales, support tickets dropped at escalation, patient referrals lost between clinics, or candidates lost between recruiter and hiring manager.
Give unit, the plural noun of what is counted (such as leads or referrals), 1 to ${LIMITS.unit} characters. Give markValue, the whole number of items one cube stands for (1 when each cube is one item). Give total, the supplied whole count entering the first stage.
Give ${LIMITS.stages[0]} to ${LIMITS.stages[1]} stages in order, each with a distinct title of 1 to ${LIMITS.title} characters naming the team or stage. Give handoffs, exactly one fewer than the stages, in order: handoffs[0] is between the first and second stage. Each has a distinct label of 1 to ${LIMITS.label} characters naming the handoff and value, the supplied whole count lost at it (0 when none is lost).
total and every handoff value are multiples of markValue; total divided by markValue is at most ${LIMITS.cubes.total}, each handoff value divided by markValue at most ${LIMITS.cubes.pile}, and every stage keeps at least one cube. Stage counts are derived from total minus the earlier losses. Never invent, estimate, round or rescale counts.
${presentationInstruction("that names the process and where its items are lost")}`;

const stageProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
};
const handoffProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  value: { type: "integer", minimum: 0, description: "Supplied whole count lost at this handoff, a multiple of markValue." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Plural noun for what is counted, such as leads." },
    markValue: { type: "integer", minimum: 1, maximum: LIMITS.markValue, description: "Items one cube stands for; it divides the total and every loss." },
    total: { type: "integer", minimum: 1, description: "Supplied whole count entering the first stage, a multiple of markValue." },
    stages: {
      type: "array", minItems: LIMITS.stages[0], maxItems: LIMITS.stages[1], description: "Stages in order.",
      items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["title"] },
    },
    handoffs: {
      type: "array", minItems: LIMITS.stages[0] - 1, maxItems: LIMITS.stages[1] - 1, description: "Handoffs between consecutive stages, one fewer than the stages.",
      items: { type: "object", additionalProperties: false, properties: handoffProperties, required: ["label", "value"] },
    },
  },
  required: ["unit", "markValue", "total", "stages", "handoffs"],
};

export const options = {
  accent: { type: "color", label: "Cube accent", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function wholeCubes(count, path, markValue) {
  if (count % markValue) throw new TypeError(`${path} ${count} is not a whole number of cubes at ${markValue} per cube; choose a markValue that divides every count`);
  return count / markValue;
}

function validStage(stage, index) {
  const path = `stages[${index}]`;
  requireObject(stage, path);
  requireKnownFields(stage, path, stageProperties);
  return { title: requiredText(stage.title, `${path}.title`, { max: LIMITS.title }) };
}

function validHandoff(handoff, index, markValue) {
  const path = `handoffs[${index}]`;
  requireObject(handoff, path);
  requireKnownFields(handoff, path, handoffProperties);
  const value = requiredNumber(handoff.value, `${path}.value`, { min: 0, integer: true });
  const cubes = wholeCubes(value, `${path}.value`, markValue);
  if (cubes > LIMITS.cubes.pile) throw new TypeError(`${path}.value gives ${cubes} cubes; choose a markValue that gives at most ${LIMITS.cubes.pile} per handoff`);
  return { label: requiredText(handoff.label, `${path}.label`, { max: LIMITS.label }), value };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const markValue = requiredNumber(value.markValue, "markValue", { min: 1, max: LIMITS.markValue, integer: true });
  const total = requiredNumber(value.total, "total", { min: 1, integer: true });
  const totalCubes = wholeCubes(total, "total", markValue);
  if (totalCubes > LIMITS.cubes.total) throw new TypeError(`total gives ${totalCubes} cubes; choose a markValue that gives at most ${LIMITS.cubes.total}`);
  const stages = requireList(value.stages, "stages", { min: LIMITS.stages[0], max: LIMITS.stages[1], noun: "stages" }).map(validStage);
  const handoffs = requireList(value.handoffs, "handoffs", { min: stages.length - 1, max: stages.length - 1, noun: "handoffs, one fewer than the stages" })
    .map((handoff, index) => validHandoff(handoff, index, markValue));
  requireDistinctText(stages.map((stage) => stage.title), "stage titles");
  requireDistinctText(handoffs.map((handoff) => handoff.label), "handoff labels");
  handoffs.reduce((kept, handoff, index) => {
    const left = kept - handoff.value;
    if (left < markValue) throw new TypeError(`stages[${index + 1}] keeps ${left} after handoffs[${index}]; every stage must keep at least one cube (${markValue})`);
    return left;
  }, total);
  return { ...presentationText(value), unit: requiredText(value.unit, "unit", { max: LIMITS.unit }), markValue, total, stages, handoffs };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutHandoffSeams(parameters, measureText, options, localize);
  return { body: React.createElement(HandoffSeamsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
