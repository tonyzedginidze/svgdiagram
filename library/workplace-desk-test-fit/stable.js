import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, decimalIntegerGrid, requireChoice, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { DESK_BANK, layoutWorkplaceDeskFit, WorkplaceDeskFitBody } from "./workplace-desk-test-fit.jsx";

export const id = "workplace-desk-test-fit";
const LIMITS = { rooms: { min: 4, max: 100 }, bays: 10, groups: 10, label: 23 };
const ORIENTATIONS = ["horizontal", "vertical"];
const groupsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": LIMITS.label},
  x: {"type": "number", "minimum": 0, "maximum": LIMITS.rooms.max},
  y: {"type": "number", "minimum": 0, "maximum": LIMITS.rooms.max},
  bays: {"type": "integer", "minimum": 1, "maximum": LIMITS.bays},
  assignedSeats: {"type": "integer", "minimum": 0, "maximum": LIMITS.bays * 2},
  orientation: { type: "string", enum: ORIENTATIONS },
};
export const systemInstruction = `Show a desk allocation on a scaled room plan, with paired desk banks and a ledger of assigned and spare capacity. It suits an office, workspace or training room with supplied desk-bank placements. Give width and height in meters, ${LIMITS.rooms.min}–${LIMITS.rooms.max} each. Give 0–${LIMITS.groups} desk banks in supplied order with label up to ${LIMITS.label} characters, x and y for the top-left corner of the full footprint (measured rightward and downward from the room origin in meters), bays from 1 to ${LIMITS.bays}, assignedSeats from zero to twice bays, and orientation horizontal or vertical. Each bay is ${DESK_BANK.bayWidth} m along the bank and two facing positions deep; the full depth including chairs is ${DESK_BANK.depth} m. Every bank fits within the room and bank interiors cannot overlap. Contact between boundaries is permitted. Multiple banks may retain the same team name. Use only supplied coordinates, counts and names. Filled positions indicate a count, never a named person assignment. ${presentationInstruction("that names the workspace allocation")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    width: {"type": "number", "minimum": LIMITS.rooms.min, "maximum": LIMITS.rooms.max},
    height: {"type": "number", "minimum": LIMITS.rooms.min, "maximum": LIMITS.rooms.max},
    groups: { type: "array", minItems: 0, maxItems: LIMITS.groups, items: { type: "object", additionalProperties: false, properties: groupsFields, required: Object.keys(groupsFields) } },
  },
  required: ["width", "height", "groups"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const width = requiredNumber(input.width, "width", LIMITS.rooms);
  const height = requiredNumber(input.height, "height", LIMITS.rooms);
  const groups = requireList(input.groups, "groups", { min: 0, max: LIMITS.groups, noun: "groups" }).map((item, i) => {
    const field = `groups[${i}]`;
    requireKnownFields(item, field, groupsFields);
    return {
      label: requiredText(item.label, field + ".label", { max: LIMITS.label }),
      x: requiredNumber(item.x, field + ".x", { min: 0, max: LIMITS.rooms.max }),
      y: requiredNumber(item.y, field + ".y", { min: 0, max: LIMITS.rooms.max }),
      bays: requiredNumber(item.bays, field + ".bays", { min: 1, max: LIMITS.bays, integer: true }),
      assignedSeats: requiredNumber(item.assignedSeats, field + ".assignedSeats", { min: 0, max: LIMITS.bays * 2, integer: true }),
      orientation: requireChoice(item.orientation, field + ".orientation", ORIENTATIONS),
    };
  });
  const { values: [roomWidth, roomHeight, bayWidth, depth, ...coords] } =
    decimalIntegerGrid([width, height, DESK_BANK.bayWidth, DESK_BANK.depth, ...groups.flatMap(({ x, y }) => [x, y])]);
  const footprints = [];
  for (const [i, group] of groups.entries()) {
    const { label, assignedSeats, orientation, bays } = group;
    if (assignedSeats > bays * 2) throw new TypeError(`${label} has more assigned seats than desk positions`);
    const x = coords[i * 2], y = coords[i * 2 + 1];
    const span = bayWidth * BigInt(bays);
    const right = x + (orientation === "vertical" ? depth : span);
    const bottom = y + (orientation === "vertical" ? span : depth);
    if (right > roomWidth || bottom > roomHeight) throw new TypeError(`${label} extends outside the supplied room`);
    if (footprints.some((box) => x < box.right && box.x < right && y < box.bottom && box.y < bottom)) {
      throw new TypeError(`${label} overlaps another supplied desk bank`);
    }
    footprints.push({ x, y, right, bottom });
  }
  return { ...presentationText(input), width, height, groups };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutWorkplaceDeskFit(parameters, measureText, options, localize);
  return { body: React.createElement(WorkplaceDeskFitBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
