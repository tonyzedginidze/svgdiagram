import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { CapacityCrateBody, layoutCapacityCrate } from "./chart-sprint-capacity-crate.jsx";

export const id = "chart-sprint-capacity-crate";

const LIMITS = Object.freeze({
  members: { min: 2, max: 6 }, commitments: { min: 2, max: 16 }, capacity: { min: 3, max: 10 }, missed: 4, name: 16, label: 24, heading: 20, unit: 12,
});

export const systemInstruction = `Show a team's capacity for one period as an open crate: one shelf per member and one cell per unit of the period, the member's unavailable units as ghost cells at the end of the shelf, and the work items packed onto their owner's shelf as blocks exactly as long as their estimates, in priority order. An item that no longer fits in its owner's remaining units is set beside the crate; later, smaller items may still fit. The diagram derives the net capacity, the unavailable and remaining totals and the effort that does not fit. Use it for sprint capacity in person-days, a consultancy team's weekly hours against assigned tasks, machine shifts against production orders or a support rota's slots against booked cases.
Give unit, the plural unit of every amount (1 to ${LIMITS.unit} characters, such as days or hours); capacity, the whole number of units each member has in the period before anything is unavailable (${LIMITS.capacity.min} to ${LIMITS.capacity.max}); members, ${LIMITS.members.min} to ${LIMITS.members.max} people or resources in the request's order, each with a distinct name (1 to ${LIMITS.name} characters) and unavailable, the supplied whole number of their units that are unavailable, such as leave or holidays (0 when none, at most capacity). Give commitments, ${LIMITS.commitments.min} to ${LIMITS.commitments.max} work items in priority order, highest first, each with a distinct label (1 to ${LIMITS.label} characters), owner, the exact name of the member it is assigned to, and value, its supplied estimate as a whole number of units from 1 to capacity. At least one item must fit and at most ${LIMITS.missed} may be left out. Give capacityLabel, unavailableLabel, remainingLabel and missedLabel (1 to ${LIMITS.heading} characters each) naming the net capacity, the unavailable units, the units still free and the items that do not fit, in the request's terms, such as Team capacity, Leave, Room left and Won't fit. Never invent estimates, members, unavailability or assignments: every number comes from the request.
${presentationInstruction("that names the team and the period")}`;

const headingSchema = (description) => ({ type: "string", minLength: 1, maxLength: LIMITS.heading, description });
const memberProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name, description: "Member or resource name." },
  unavailable: { type: "integer", minimum: 0, maximum: LIMITS.capacity.max, description: "Supplied whole units of the member's capacity that are unavailable, at most capacity." },
};
const commitmentProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "Work item name." },
  owner: { type: "string", minLength: 1, maxLength: LIMITS.name, description: "Exact name of the member the item is assigned to." },
  value: { type: "integer", minimum: 1, maximum: LIMITS.capacity.max, description: "Supplied estimate in whole units, at most capacity." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Plural unit of the capacity and every estimate." },
    capacity: { type: "integer", minimum: LIMITS.capacity.min, maximum: LIMITS.capacity.max, description: "Whole units each member has in the period before unavailability." },
    members: {
      type: "array", minItems: LIMITS.members.min, maxItems: LIMITS.members.max, description: "Members in the request's order.",
      items: { type: "object", additionalProperties: false, properties: memberProperties, required: ["name", "unavailable"] },
    },
    commitments: {
      type: "array", minItems: LIMITS.commitments.min, maxItems: LIMITS.commitments.max, description: "Work items in priority order, highest first.",
      items: { type: "object", additionalProperties: false, properties: commitmentProperties, required: ["label", "owner", "value"] },
    },
    capacityLabel: headingSchema("Heading naming the derived net capacity."),
    unavailableLabel: headingSchema("Heading naming the unavailable units."),
    remainingLabel: headingSchema("Heading naming the derived units still free."),
    missedLabel: headingSchema("Heading naming the items that do not fit."),
  },
  required: ["unit", "capacity", "members", "commitments", "capacityLabel", "unavailableLabel", "remainingLabel", "missedLabel"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

// Each item, in priority order, goes onto its owner's shelf after the items already there when it fits in the units the
// owner has left; otherwise it is left out. Returns each item's start unit on its shelf, or null when left out.
export function packCommitments({ capacity, members, commitments }) {
  const used = new Map(members.map((member) => [member.name, 0]));
  const available = new Map(members.map((member) => [member.name, capacity - member.unavailable]));
  return commitments.map((item) => {
    const start = used.get(item.owner);
    if (start + item.value > available.get(item.owner)) return null;
    used.set(item.owner, start + item.value);
    return start;
  });
}

export function validate(value) {
  requireKnownFields(requireObject(value, "parameters"), "parameters", responseSchema.properties);
  const capacity = requiredNumber(value.capacity, "capacity", { min: LIMITS.capacity.min, max: LIMITS.capacity.max, integer: true });
  const members = requireList(value.members, "members", { ...LIMITS.members, noun: "members" }).map((member, index) => {
    const field = `members[${index}]`;
    requireKnownFields(requireObject(member, field), field, memberProperties);
    return {
      name: requiredExactText(member.name, `${field}.name`, { max: LIMITS.name }),
      unavailable: requiredNumber(member.unavailable, `${field}.unavailable`, { min: 0, max: capacity, integer: true }),
    };
  });
  requireDistinctText(members.map((member) => member.name), "member names");
  const names = new Set(members.map((member) => member.name));
  const commitments = requireList(value.commitments, "commitments", { ...LIMITS.commitments, noun: "commitments" }).map((item, index) => {
    const field = `commitments[${index}]`;
    requireKnownFields(requireObject(item, field), field, commitmentProperties);
    const owner = requiredExactText(item.owner, `${field}.owner`, { max: LIMITS.name });
    if (!names.has(owner)) throw new TypeError(`${field}.owner "${owner}" is not the exact name of a member`);
    return {
      label: requiredText(item.label, `${field}.label`, { max: LIMITS.label }), owner,
      value: requiredNumber(item.value, `${field}.value`, { min: 1, max: capacity, integer: true }),
    };
  });
  requireDistinctText(commitments.map((item) => item.label), "commitment labels");
  const starts = packCommitments({ capacity, members, commitments });
  const missed = starts.filter((start) => start === null).length;
  if (missed === commitments.length) throw new TypeError("No item fits its owner's available units; at least one must fit");
  if (missed > LIMITS.missed) throw new TypeError(`${missed} items do not fit; at most ${LIMITS.missed} may be left out`);
  const headings = Object.fromEntries(["capacityLabel", "unavailableLabel", "remainingLabel", "missedLabel"].map((key) => [key, requiredText(value[key], key, { max: LIMITS.heading })]));
  requireDistinctText(Object.values(headings), "headings");
  return { ...presentationText(value), unit: requiredText(value.unit, "unit", { max: LIMITS.unit }), capacity, members, commitments, ...headings };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCapacityCrate({ ...parameters, starts: packCommitments(parameters) }, measureText, options, localize);
  return { body: React.createElement(CapacityCrateBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
