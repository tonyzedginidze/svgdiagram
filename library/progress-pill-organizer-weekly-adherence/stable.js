import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireChoice, requireDistinctText, requireKnownFields, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { DOSE_KINDS, PillOrganizerBody, layoutPillOrganizer } from "./progress-pill-organizer-weekly-adherence.jsx";

export const id = "progress-pill-organizer-weekly-adherence";

const LIMITS = Object.freeze({ periods: { min: 5, max: 7 }, slots: { min: 1, max: 3 }, period: 4, label: 14 });

export const systemInstruction = `Show a week of recurring check-ins as a stepped pill organizer: one column of compartments per period and one tier per routine, a done compartment open and empty, a missed one shut on its pills, an upcoming one shut and full, with the share of due compartments done derived from the statuses. Use for medication or supplement doses, daily workouts or practice sessions, stand-ups and check-in calls, or daily backups and safety checks.
Give ${LIMITS.periods.min} to ${LIMITS.periods.max} periods in time order, each a short name of 1 to ${LIMITS.period} characters printed on the lids (such as Mon or D1); names must differ. Give ${LIMITS.slots.min} to ${LIMITS.slots.max} slots in the order they fall within a period (such as Morning, Midday, Evening), each with a label of 1 to ${LIMITS.label} characters naming the routine and values: one status per period, in period order, each "done", "missed" or "upcoming". Statuses read in time order, period by period and slot by slot within a period, so every compartment after the first upcoming one is upcoming too, and at least one compartment is done or missed. Use only statuses the request states; never invent results, dates or numbers.
${presentationInstruction("that names the routine and the week")}`;

const slotProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  values: { type: "array", minItems: LIMITS.periods.min, maxItems: LIMITS.periods.max, items: { type: "string", enum: DOSE_KINDS } },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    periods: { type: "array", minItems: LIMITS.periods.min, maxItems: LIMITS.periods.max, items: { type: "string", minLength: 1, maxLength: LIMITS.period } },
    slots: { type: "array", minItems: LIMITS.slots.min, maxItems: LIMITS.slots.max, items: { type: "object", additionalProperties: false, properties: slotProperties, required: ["label", "values"] } },
  },
  required: ["periods", "slots"],
};

export const options = {
  accent: { type: "color", label: "Open lids", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validSlot(slot, index, count) {
  const path = `slots[${index}]`;
  requireKnownFields(slot, path, slotProperties);
  const values = requireList(slot.values, `${path}.values`, { min: count, max: count, noun: "statuses, one per period" })
    .map((value, at) => requireChoice(value, `${path}.values[${at}]`, DOSE_KINDS));
  return { label: requiredText(slot.label, `${path}.label`, { max: LIMITS.label }), values };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const periods = requireList(value.periods, "periods", { ...LIMITS.periods, noun: "periods" }).map((period, index) => requiredText(period, `periods[${index}]`, { max: LIMITS.period }));
  requireDistinctText(periods, "periods");
  const slots = requireList(value.slots, "slots", { ...LIMITS.slots, noun: "slots" }).map((slot, index) => validSlot(slot, index, periods.length));
  requireDistinctText(slots.map((slot) => slot.label), "slot labels");
  const timeline = periods.flatMap((period, column) => slots.map((slot) => ({ period, label: slot.label, kind: slot.values[column] })));
  const firstUpcoming = timeline.findIndex((dose) => dose.kind === "upcoming");
  const late = firstUpcoming < 0 ? undefined : timeline.slice(firstUpcoming).find((dose) => dose.kind !== "upcoming");
  if (late) throw new TypeError(`${late.period} ${late.label} is ${late.kind} after an upcoming compartment; statuses read in time order, so everything after the first upcoming one is upcoming`);
  if (firstUpcoming === 0) throw new TypeError("At least one compartment must be done or missed for adherence to be derived");
  return { ...presentationText(value), periods, slots };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPillOrganizer(parameters, measureText, options, localize);
  return { body: React.createElement(PillOrganizerBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
