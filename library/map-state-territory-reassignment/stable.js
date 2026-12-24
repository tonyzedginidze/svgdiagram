import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, GEOGRAPHIC_FEATURES, requireDistinctText, requireList, requiredExactText, requiredText,
} from "svgdiagram-ai/kit";
import { TerritoryReassignmentBody, layoutTerritoryReassignment } from "./map-state-territory-reassignment.jsx";

export const id = "map-state-territory-reassignment";
const LIMITS = { groups: 4, regions: 15, changes: 6 };
const STATES = new Set(GEOGRAPHIC_FEATURES.unitedStates.map(({ id }) => id));
export const systemInstruction = `Compare two supplied versions of a US territory plan on matched state maps. It suits service, sales and support coverage across named territories. Give distinct beforeLabel and afterLabel up to 21 characters; 1–${LIMITS.groups} groups, each with distinct label up to 18 characters and an exact id up to 15 ASCII letters, digits, underscores and hyphens beginning with a letter; and 1–${LIMITS.regions} region records in supplied order. Each record gives an exact uppercase atlas stateCode and exact before and after group ids. A state occurs once, every group occurs in at least one plan, and 0–${LIMITS.changes} states change territory. Counts and the transfer ledger derive from those assignments. Never infer memberships or boundaries for omitted states. ${presentationInstruction("that names the territory plan")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    beforeLabel: {"type": "string", "minLength": 1, "maxLength": 21},
    afterLabel: {"type": "string", "minLength": 1, "maxLength": 21},
    groups: {
      "type": "array",
      "minItems": 1,
      "maxItems": LIMITS.groups,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "id": {
            "type": "string",
            "pattern": "^[A-Za-z][A-Za-z0-9_-]{0,14}$",
            "maxLength": 15
          },
          "label": {
            "type": "string",
            "minLength": 1,
            "maxLength": 18
          }
        },
        "required": [
          "id",
          "label"
        ]
      }
    },
    regions: {
      "type": "array",
      "minItems": 1,
      "maxItems": LIMITS.regions,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "stateCode": {
            "type": "string",
            "enum": [...STATES],
            "maxLength": 2
          },
          "before": {
            "type": "string",
            "pattern": "^[A-Za-z][A-Za-z0-9_-]{0,14}$",
            "maxLength": 15
          },
          "after": {
            "type": "string",
            "pattern": "^[A-Za-z][A-Za-z0-9_-]{0,14}$",
            "maxLength": 15
          }
        },
        "required": [
          "stateCode",
          "before",
          "after"
        ]
      }
    },
  },
  required: ["beforeLabel","afterLabel","groups","regions"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const beforeLabel = requiredText(input.beforeLabel, "beforeLabel", { max: fields.beforeLabel.maxLength });
  const afterLabel = requiredText(input.afterLabel, "afterLabel", { max: fields.afterLabel.maxLength });
  requireDistinctText([beforeLabel, afterLabel], "plan labels");
  const groupSchema = fields.groups.items.properties;
  const groups = requireList(input.groups, "groups", { min: fields.groups.minItems, max: fields.groups.maxItems }).map((entry, i) => {
    const field = "groups[" + i + "]";
    requireKnownFields(entry, field, groupSchema);
    const id = requiredExactText(entry.id, field + ".id", { max: groupSchema.id.maxLength });
    if (!new RegExp(groupSchema.id.pattern).test(id)) throw new TypeError(field + " needs a valid id");
    return { id, label: requiredText(entry.label, field + ".label", { max: groupSchema.label.maxLength }) };
  });
  const ids = new Set(groups.map(({ id }) => id));
  if (ids.size !== groups.length) throw new TypeError("Group ids must be distinct");
  requireDistinctText(groups.map(({ label }) => label), "group names");
  const schema = fields.regions.items.properties;
  const regions = requireList(input.regions, "regions", { min: fields.regions.minItems, max: fields.regions.maxItems }).map((entry, i) => {
    const field = "regions[" + i + "]";
    requireKnownFields(entry, field, schema);
    const stateCode = requiredExactText(entry.stateCode, field + ".stateCode", { max: schema.stateCode.maxLength });
    const before = requiredExactText(entry.before, field + ".before", { max: schema.before.maxLength });
    const after = requiredExactText(entry.after, field + ".after", { max: schema.after.maxLength });
    if (!STATES.has(stateCode) || !ids.has(before) || !ids.has(after)) throw new TypeError(field + " must name exact known state and group ids");
    return { stateCode, before, after };
  });
  if (new Set(regions.map(({ stateCode }) => stateCode)).size !== regions.length) throw new TypeError("Give one assignment per state");
  if (regions.filter(({ before, after }) => before !== after).length > LIMITS.changes) throw new TypeError(`At most ${LIMITS.changes} states fit in the change ledger`);
  for (const id of ids) if (!regions.some(({ before, after }) => before === id || after === id)) throw new TypeError(id + " must have at least one assignment");
  return { ...presentationText(input), beforeLabel, afterLabel, groups, regions };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutTerritoryReassignment(parameters, measureText, options, localize);
  return { body: React.createElement(TerritoryReassignmentBody, { layout, localize }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
