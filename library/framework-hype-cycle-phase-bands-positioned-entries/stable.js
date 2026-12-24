import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES,
  DESIGN_STYLE_OPTIONS,
  presentationText,
  presentationInstruction,
  requireObject,
  requireList,
  requiredText,
  optionalText,
  requireChoice,
  requireAllOrNone,
  requireDistinctText,
  requireKnownFields,
} from "svgdiagram-ai/kit";
import {
  HYPE_STAGES,
  PLATEAU_TIMES,
  layoutHypeCycle,
  HypeCycleBody,
} from "./framework-hype-cycle-phase-bands-positioned-entries.jsx";

const STAGE_IDS = HYPE_STAGES.map((s) => s.id);
const TIME_IDS = PLATEAU_TIMES.map((t) => t.id);
const LIMITS = Object.freeze({ entries: { min: 4, max: 14 }, perStage: 4, label: 24, stageName: 32, timeLabel: 24 });

export const id = "framework-hype-cycle-phase-bands-positioned-entries";
export const systemInstruction = `Draw a hype cycle: one schematic expectations curve over time, divided into five fixed stages in order — trigger (innovation trigger), peak (peak of inflated expectations), trough (trough of disillusionment), slope (slope of enlightenment), plateau (plateau of productivity). Use it for technologies, product categories, management practices, marketing channels or consumer trends whose adoption is being assessed. Give entries: ${LIMITS.entries.min} to ${LIMITS.entries.max}, each with a label of 1–${LIMITS.label} characters and its stage id; at most ${LIMITS.perStage} entries per stage. Within a stage, list entries in the order they progress along the curve: the drawing places them evenly in that order. Optionally give timeToPlateau for every entry or for none: under-2, 2-5, 5-10 or over-10 years until mainstream productivity; take it only from the request or well-established assessments, never guess. Only when the request is in another language than English, give stageNames: exactly five distinct stage headings of 1–${LIMITS.stageName} characters in stage order, and, when timeToPlateau is given, timeToPlateauLabel: the heading of the time-to-plateau key of 1–${LIMITS.timeLabel} characters, meaning years to plateau. Positions are qualitative: never imply measured expectations or dates. ${presentationInstruction("that names the assessed field")}`;

const entrySchema = {
  type: "object",
  properties: {
    label: { type: "string", minLength: 1, maxLength: LIMITS.label },
    stage: { type: "string", enum: STAGE_IDS },
    timeToPlateau: { type: "string", enum: TIME_IDS },
  },
  required: ["label", "stage"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    entries: {
      type: "array",
      minItems: LIMITS.entries.min,
      maxItems: LIMITS.entries.max,
      items: entrySchema,
    },
    stageNames: {
      type: "array",
      minItems: STAGE_IDS.length,
      maxItems: STAGE_IDS.length,
      items: { type: "string", minLength: 1, maxLength: LIMITS.stageName },
    },
    timeToPlateauLabel: { type: "string", minLength: 1, maxLength: LIMITS.timeLabel },
  },
  required: ["entries"],
};

export const options = {
  cardShape: DESIGN_STYLE_OPTIONS.cardShape,
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  accent: { type: "color", label: "Accent", optional: true },
};

function validEntry(e, i) {
  const field = `entries[${i}]`;
  requireObject(e, field);
  requireKnownFields(e, field, entrySchema.properties);
  return {
    label: requiredText(e.label, `${field}.label`, { max: LIMITS.label }),
    stage: requireChoice(e.stage, `${field}.stage`, STAGE_IDS),
    ...(e.timeToPlateau !== undefined && {
      timeToPlateau: requireChoice(e.timeToPlateau, `${field}.timeToPlateau`, TIME_IDS),
    }),
  };
}

export function validate(v) {
  requireObject(v, "parameters");
  requireList(v.entries, "entries", { ...LIMITS.entries, noun: "entries" });
  const entries = v.entries.map(validEntry);
  requireDistinctText(entries.map((e) => e.label), "entries[].label");
  requireAllOrNone(entries, "timeToPlateau", "timeToPlateau must be given for every entry or for none");
  for (const stage of STAGE_IDS) {
    if (entries.filter((e) => e.stage === stage).length > LIMITS.perStage)
      throw new TypeError(`At most ${LIMITS.perStage} entries can sit in the ${stage} stage`);
  }
  let stageNames;
  if (v.stageNames !== undefined) {
    requireList(v.stageNames, "stageNames", { min: STAGE_IDS.length, max: STAGE_IDS.length, noun: "stage names" });
    stageNames = v.stageNames.map((n, i) => requiredText(n, `stageNames[${i}]`, { max: LIMITS.stageName }));
    requireDistinctText(stageNames, "stageNames");
  }
  const timeToPlateauLabel = optionalText(v.timeToPlateauLabel, "timeToPlateauLabel", { max: LIMITS.timeLabel });
  const translatedKey = Boolean(stageNames) && entries.some((e) => e.timeToPlateau);
  if ((timeToPlateauLabel !== undefined) !== translatedKey)
    throw new TypeError("Give timeToPlateauLabel exactly when both stageNames and timeToPlateau are given");
  return {
    ...presentationText(v),
    entries,
    ...(stageNames && { stageNames }),
    ...(timeToPlateauLabel !== undefined && { timeToPlateauLabel }),
  };
}

export function render({ title, subtext, ...v }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutHypeCycle(v, measureText, options, localize);
  return {
    body: React.createElement(HypeCycleBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
