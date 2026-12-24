import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireKnownFields, requireList, requiredIcon,
  requiredText,
} from "svgdiagram-ai/kit";
import { AdventDoorsBody, layoutAdventDoors } from "./timeline-advent-calendar-doors-countdown.jsx";

export const id = "timeline-advent-calendar-doors-countdown";

const LIMITS = Object.freeze({ doors: { min: 8, max: 24 }, title: 28 });

export const systemInstruction = `Show a countdown of ${LIMITS.doors.min} to ${LIMITS.doors.max} numbered days or milestones as the doors of an advent calendar box: doors whose work is done stand open on their hinges and reveal an icon of what was completed, doors still to come stay closed and show their number, today's door is highlighted, and an earlier door that is not done stays closed and is marked late. The diagram counts the doors opened, the late doors and the doors still to go after today, and lists the opened, late and current doors by number. Use for the working days before a launch, the milestones of a migration, the weeks of an onboarding programme or the sprints before a release.
Give the doors in order from the first (door 1) to the last, the goal. For each door give checked: true when its work is done and false otherwise. A checked door needs a title of 1 to ${LIMITS.title} characters naming what was completed and a Tabler icon for it, such as tabler:file-check, tabler:server or tabler:rocket. Give todayDoor, the number of today's door from 1 to the number of doors. A door before today that is not checked is late and needs a title naming the overdue work; today's door needs a title naming today's work; a later door that is not checked has no title and no icon. Never give an icon to a door that is not checked. Use only the progress and dates the request states; never invent completed work, numbers or dates.
${presentationInstruction("that names the goal being counted down to")}`;

const doorProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  icon: { type: "string" },
  checked: { type: "boolean" },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    doors: { type: "array", minItems: LIMITS.doors.min, maxItems: LIMITS.doors.max, items: { type: "object", additionalProperties: false, properties: doorProperties, required: ["checked"] } },
    todayDoor: { type: "integer", minimum: 1, maximum: LIMITS.doors.max },
  },
  required: ["doors", "todayDoor"],
};

export const options = {
  accent: { type: "color", label: "Accent", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validDoor(door, index, todayDoor) {
  const path = `doors[${index}]`, number = index + 1;
  requireKnownFields(door, path, doorProperties);
  if (typeof door.checked !== "boolean") throw new TypeError(`${path}.checked must be true or false`);
  const late = number < todayDoor && !door.checked;
  const named = door.checked || late || number === todayDoor;
  if (!named && door.title !== undefined) throw new TypeError(`${path} is a later door that is not checked, so it has no title`);
  if (!door.checked && door.icon !== undefined) throw new TypeError(`${path} is not checked, so it stays closed and has no icon`);
  const title = named ? requiredText(door.title, `${path}.title`, { max: LIMITS.title }) : optionalText(door.title, `${path}.title`, { max: LIMITS.title });
  return {
    checked: door.checked,
    ...(title !== undefined && { title }),
    ...(door.checked && { icon: requiredIcon(door.icon, `${path}.icon`) }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const raw = requireList(value.doors, "doors", { ...LIMITS.doors, noun: "doors" });
  const todayDoor = value.todayDoor;
  if (!Number.isInteger(todayDoor) || todayDoor < 1 || todayDoor > raw.length) throw new TypeError(`todayDoor must be a whole number from 1 to ${raw.length}`);
  return { ...presentationText(value), doors: raw.map((door, index) => validDoor(door, index, todayDoor)), todayDoor };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutAdventDoors(parameters, measureText, options, localize);
  return { body: React.createElement(AdventDoorsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
