import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { BookshelfBody, layoutBookshelf } from "./chart-bookshelf-written-missing-docs.jsx";

export const id = "chart-bookshelf-written-missing-docs";

const LIMITS = Object.freeze({ groups: { min: 3, max: 5 }, label: 24, perShelf: 16, stateLabel: 20 });

export const systemInstruction = `Show coverage gaps as a bookshelf: one shelf per area, top to bottom in the given order, holding one standing book per item that exists and one dashed empty slot per item still missing, with each shelf's share of items in place derived beside it and a key totaling both states. Use for gaps counted per area: documentation pages written against pages missing per product area, policies in place against those required per department, training modules built against planned per team, runbooks written per service.
Give groups, ${LIMITS.groups.min} to ${LIMITS.groups.max}, each with label (1 to ${LIMITS.label} characters, the area's name), placedCount, the supplied whole number of its items in place, and missingCount, the supplied whole number still missing; each shelf holds 1 to ${LIMITS.perShelf} items in all. Give placedLabel and missingLabel, the names of the two states (1 to ${LIMITS.stateLabel} characters each, such as Written and Missing). Use only supplied counts; never invent or estimate them. Book heights and shades are decorative and carry no data.
${presentationInstruction("that names what is being covered")}`;

const countSchema = (description) => ({ type: "integer", minimum: 0, maximum: LIMITS.perShelf, description });

const groupProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "The area's name." },
  placedCount: countSchema("Supplied whole number of the area's items in place."),
  missingCount: countSchema("Supplied whole number of the area's items still missing."),
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    groups: {
      type: "array",
      minItems: LIMITS.groups.min,
      maxItems: LIMITS.groups.max,
      description: `Areas, top shelf first, each holding 1 to ${LIMITS.perShelf} items in all.`,
      items: { type: "object", additionalProperties: false, properties: groupProperties, required: ["label", "placedCount", "missingCount"] },
    },
    placedLabel: { type: "string", minLength: 1, maxLength: LIMITS.stateLabel, description: "Name of the state of items in place." },
    missingLabel: { type: "string", minLength: 1, maxLength: LIMITS.stateLabel, description: "Name of the state of items still missing." },
  },
  required: ["groups", "placedLabel", "missingLabel"],
};

export const options = Object.fromEntries(["typography", "spacing", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validGroup(group, index) {
  const path = `groups[${index}]`;
  requireKnownFields(requireObject(group, path), path, groupProperties);
  const valid = {
    label: requiredText(group.label, `${path}.label`, { max: LIMITS.label }),
    placedCount: requiredNumber(group.placedCount, `${path}.placedCount`, { min: 0, max: LIMITS.perShelf, integer: true }),
    missingCount: requiredNumber(group.missingCount, `${path}.missingCount`, { min: 0, max: LIMITS.perShelf, integer: true }),
  };
  const total = valid.placedCount + valid.missingCount;
  if (total < 1 || total > LIMITS.perShelf) throw new TypeError(`${path} holds ${total} items; give 1 to ${LIMITS.perShelf} in all`);
  return valid;
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const groups = requireList(value.groups, "groups", { ...LIMITS.groups, noun: "groups" }).map(validGroup);
  requireDistinctText(groups.map((group) => group.label), "group labels");
  const placedLabel = requiredText(value.placedLabel, "placedLabel", { max: LIMITS.stateLabel });
  const missingLabel = requiredText(value.missingLabel, "missingLabel", { max: LIMITS.stateLabel });
  requireDistinctText([placedLabel, missingLabel], "state labels");
  return { ...presentationText(value), groups, placedLabel, missingLabel };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBookshelf(parameters, measureText, options, localize);
  return { body: React.createElement(BookshelfBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
