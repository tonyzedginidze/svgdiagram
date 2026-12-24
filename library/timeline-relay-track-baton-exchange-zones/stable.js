import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, calendarDay, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { RelayTrackBody, layoutRelayTrack } from "./timeline-relay-track-baton-exchange-zones.jsx";

export const id = "timeline-relay-track-baton-exchange-zones";

const LIMITS = Object.freeze({ phases: { min: 3, max: 6 }, owner: 24, label: 28 });
const DATE_PATTERN = "^(?!0000)[0-9]{4}-[0-9]{2}-[0-9]{2}$";

export const systemInstruction = `Show ${LIMITS.phases.min} to ${LIMITS.phases.max} consecutive phases handed from one owner to the next as legs of one relay lane, each leg as long as its elapsed days on a shared date scale; where consecutive phases overlap the lane splits into an exchange zone, and where a gap separates them the lane breaks with a dropped baton. Use for dated handoffs between owners: project phases moving between teams, shift or on-call coverage, leadership or vendor transitions, a product passing from build to support.
Give the phases in order, each with an owner of 1 to ${LIMITS.owner} characters naming the accountable person or team, a label of 1 to ${LIMITS.label} characters naming the phase, and start and end as real YYYY-MM-DD dates: start is the day the owner takes over and end the day they finish, so a phase starting on the previous end date is a same-day handoff. Starts and ends must each strictly increase from phase to phase, and a phase may overlap only the phase right before it. Overlaps and gaps are derived from the dates; never invent dates.
${presentationInstruction("that names what is handed over")}`;

const phaseProperties = {
  owner: { type: "string", minLength: 1, maxLength: LIMITS.owner },
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  start: { type: "string", pattern: DATE_PATTERN },
  end: { type: "string", pattern: DATE_PATTERN },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    phases: { type: "array", minItems: LIMITS.phases.min, maxItems: LIMITS.phases.max, items: { type: "object", additionalProperties: false, properties: phaseProperties, required: ["owner", "label", "start", "end"] } },
  },
  required: ["phases"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validPhase(phase, index) {
  const path = `phases[${index}]`;
  requireKnownFields(phase, path, phaseProperties);
  const startDay = calendarDay(phase.start, `${path}.start`), endDay = calendarDay(phase.end, `${path}.end`);
  if (!(endDay > startDay)) throw new TypeError(`${path}.end must be after its start`);
  return {
    owner: requiredText(phase.owner, `${path}.owner`, { max: LIMITS.owner }),
    label: requiredText(phase.label, `${path}.label`, { max: LIMITS.label }),
    start: phase.start, end: phase.end,
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const phases = requireList(value.phases, "phases", { ...LIMITS.phases, noun: "phases" }).map(validPhase);
  const days = phases.map((phase) => [calendarDay(phase.start, "start"), calendarDay(phase.end, "end")]);
  days.forEach(([start, end], index) => {
    if (!index) return;
    const [previousStart, previousEnd] = days[index - 1];
    if (!(start > previousStart)) throw new TypeError(`phases[${index}].start must be after the previous phase's start`);
    if (!(end > previousEnd)) throw new TypeError(`phases[${index}].end must be after the previous phase's end`);
    if (index > 1 && start < days[index - 2][1]) throw new TypeError(`phases[${index}] may overlap only the phase right before it, not phases[${index - 2}]`);
  });
  requireDistinctText(phases.map((phase) => phase.label), "phase labels");
  return { ...presentationText(value), phases };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRelayTrack(parameters, measureText, options, localize);
  return { body: React.createElement(RelayTrackBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
