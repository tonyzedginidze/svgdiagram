import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalTimeLabel, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { GoalpostPitchBody, layoutGoalpostPitch, pitchScale } from "./chart-pitch-moving-goalposts-target-revisions.jsx";

export const id = "chart-pitch-moving-goalposts-target-revisions";

const LIMITS = Object.freeze({ revisions: { min: 2, max: 6 }, date: 12, description: 56, currentLabel: 24, prefix: 3, suffix: 12 });

export const systemInstruction = `Show one measure's target as goal frames standing on a solid pitch whose yard lines are a value scale: each supplied revision of the target is a goal at its value, earlier revisions ghosted and the latest solid, with arrows hopping from each target to the next labelled with the change, and a ball on the pitch at the actual value. Use for a target revised while results came in: a sales quota raised mid-quarter, a project scope rebaselined, a KPI redefined, a fundraising goal lifted.
Give ${LIMITS.revisions.min} to ${LIMITS.revisions.max} revisions oldest first, the last being the current target, each with a date of 1 to ${LIMITS.date} characters (a month, quarter or day as written, such as Aug 2026), a target: one finite number taken from the request, different from the previous revision's, and a description of 1 to ${LIMITS.description} characters giving the reason for that target. value is the actual result so far, one finite number in the same unit and magnitude as the targets; currentLabel (1 to ${LIMITS.currentLabel} characters) names it, such as Booked by 31 Oct. Never invent or estimate a target, an actual value or a date; changes and the gap to the current target are derived.
Optional prefix up to ${LIMITS.prefix} characters (such as $) and suffix up to ${LIMITS.suffix} characters (such as M, % or points) preserve the supplied unit; omit an unknown unit.
${presentationInstruction("that names the measure and its moving target")}`;

const revisionProperties = {
  date: { type: "string", minLength: 1, maxLength: LIMITS.date },
  target: { type: "number" },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    revisions: {
      type: "array", minItems: LIMITS.revisions.min, maxItems: LIMITS.revisions.max,
      items: { type: "object", additionalProperties: false, properties: revisionProperties, required: ["date", "target", "description"] },
    },
    value: { type: "number" },
    currentLabel: { type: "string", minLength: 1, maxLength: LIMITS.currentLabel },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
  },
  required: ["revisions", "value", "currentLabel"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validRevision(revision, index) {
  const path = `revisions[${index}]`;
  requireObject(revision, path);
  requireKnownFields(revision, path, revisionProperties);
  const date = optionalTimeLabel(revision.date, `${path}.date`, { max: LIMITS.date });
  if (date === undefined) throw new TypeError(`${path}.date is required: give the revision's month, quarter or day as written`);
  return {
    date,
    target: requiredNumber(revision.target, `${path}.target`),
    description: requiredText(revision.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const revisions = requireList(value.revisions, "revisions", { ...LIMITS.revisions, noun: "revisions" }).map(validRevision);
  requireDistinctText(revisions.map((revision) => revision.date), "revision dates");
  revisions.slice(1).forEach((revision, index) => {
    if (revision.target === revisions[index].target) throw new TypeError(`revisions[${index + 1}].target repeats the previous target: a revision must move it`);
  });
  const actual = requiredNumber(value.value, "value");
  const scale = pitchScale(revisions.map((revision) => revision.target), actual);
  if (!scale.fits) throw new TypeError("Two targets are too close on the scale these values span to stand as separate goals: give targets that differ more, or fewer revisions");
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  return {
    ...presentationText(value),
    revisions,
    value: actual,
    currentLabel: requiredText(value.currentLabel, "currentLabel", { max: LIMITS.currentLabel }),
    ...(prefix !== undefined && { prefix }),
    ...(suffix !== undefined && { suffix }),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutGoalpostPitch(parameters, measureText, options, localize);
  return { body: React.createElement(GoalpostPitchBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
