import React from "react";
import { englishLabels, DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireKnownFields, requireList, requireObject, requiredText } from "svgdiagram-ai/kit";
import { ValueSlabsBody, layoutValueSlabs } from "./timeline-isometric-value-height-duration-slabs-milestone-flags.jsx";

export const id = "timeline-isometric-value-height-duration-slabs-milestone-flags";
const LIMITS = Object.freeze({ phases: { min: 2, max: 5 }, title: 24, span: 40, milestones: { min: 2, max: 7 }, label: 36, valueLabel: 28, prefix: 3, suffix: 12 });
const YEAR = "^[0-9]{4}$";

export const systemInstruction = `Show a growth story as two to five consecutive phases laid end to end as projected slabs on one plinth: each slab's length is exactly proportional to its duration in years and its height exactly proportional to one supplied measure of that phase from a shared zero, with two to seven milestones standing as flags on the slabs at their exact year. Suits a company's headcount or revenue by era, a product's users by stage, a city's population by period or a programme's budget by phase. Give valueLabel of 1–${LIMITS.valueLabel} characters naming the one measure every phase shares, such as Team size or Annual revenue, optional prefix of 1–${LIMITS.prefix} characters for a common currency symbol and optional suffix of 1–${LIMITS.suffix} characters for the common unit or magnitude. Give phases in chronological order, each with a title of 1–${LIMITS.title} characters, start and end as four-digit years and a value of zero or more in that measure, taken only from the request; each phase starts in the year the previous one ends, ends after it starts, and the whole history spans at most ${LIMITS.span} years. Never invent or estimate values. Give milestones with a four-digit year inside the phases' range and a label of 1–${LIMITS.label} characters saying what happened; milestones may share a year. Use only years supplied in the request; never invent years, dates or numbers. ${presentationInstruction("that names the history")}`;

const phaseProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  value: { type: "number", minimum: 0 },
  start: { type: "string", pattern: YEAR },
  end: { type: "string", pattern: YEAR },
};
const milestoneProperties = {
  year: { type: "string", pattern: YEAR },
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    phases: {
      type: "array",
      minItems: LIMITS.phases.min,
      maxItems: LIMITS.phases.max,
      items: { type: "object", additionalProperties: false, properties: phaseProperties, required: ["title", "start", "end", "value"] },
    },
    milestones: {
      type: "array",
      minItems: LIMITS.milestones.min,
      maxItems: LIMITS.milestones.max,
      items: { type: "object", additionalProperties: false, properties: milestoneProperties, required: ["year", "label"] },
    },
  },
  required: ["valueLabel", "phases", "milestones"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function requiredYear(value, field) {
  if (typeof value !== "string" || !new RegExp(YEAR).test(value)) throw new TypeError(`${field} must be a four-digit year`);
  return value;
}

function validPhases(value) {
  const phases = requireList(value, "phases", { ...LIMITS.phases, noun: "phases" }).map((phase, index) => {
    const field = `phases[${index}]`;
    requireObject(phase, field);
    requireKnownFields(phase, field, phaseProperties);
    const valid = { title: requiredText(phase.title, `${field}.title`, { max: LIMITS.title }), start: requiredYear(phase.start, `${field}.start`), end: requiredYear(phase.end, `${field}.end`) };
    if (!Number.isFinite(phase.value) || phase.value < 0) throw new TypeError(`${field}.value must be a finite number of zero or more`);
    valid.value = phase.value;
    if (Number(valid.end) <= Number(valid.start)) throw new TypeError(`${field}.end must come after its start`);
    return valid;
  });
  phases.slice(1).forEach((phase, index) => {
    if (phase.start !== phases[index].end) throw new TypeError(`phases[${index + 1}].start must equal the previous phase's end, ${phases[index].end}`);
  });
  if (Number(phases.at(-1).end) - Number(phases[0].start) > LIMITS.span) throw new TypeError(`The phases may span at most ${LIMITS.span} years`);
  return phases;
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const valueLabel = requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel });
  const prefix = optionalUnit(value.prefix, "prefix", { max: LIMITS.prefix });
  const suffix = optionalUnit(value.suffix, "suffix", { max: LIMITS.suffix });
  const phases = validPhases(value.phases);
  const first = Number(phases[0].start), last = Number(phases.at(-1).end);
  const milestones = requireList(value.milestones, "milestones", { ...LIMITS.milestones, noun: "milestones" }).map((milestone, index) => {
    const field = `milestones[${index}]`;
    requireObject(milestone, field);
    requireKnownFields(milestone, field, milestoneProperties);
    const year = requiredYear(milestone.year, `${field}.year`);
    if (Number(year) < first || Number(year) > last) throw new TypeError(`${field}.year must lie from ${phases[0].start} to ${phases.at(-1).end}`);
    return { year, label: requiredText(milestone.label, `${field}.label`, { max: LIMITS.label }) };
  });
  return { ...presentationText(value), valueLabel, ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }), phases, milestones };
}

export function render({ title, subtext, ...timeline }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutValueSlabs(timeline, measureText, options, localize);
  return { body: React.createElement(ValueSlabsBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
