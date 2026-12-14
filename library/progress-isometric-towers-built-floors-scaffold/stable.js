import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { ScaffoldTowersBody, layoutScaffoldTowers } from "./progress-isometric-towers-built-floors-scaffold.jsx";

export const id = "progress-isometric-towers-built-floors-scaffold";

const LIMITS = Object.freeze({ towers: { min: 2, max: 5 }, name: 20, description: 48, unit: 16, planned: 40 });

export const systemInstruction = `Show ${LIMITS.towers.min} to ${LIMITS.towers.max} efforts as towers under construction on one shared plinth, one storey per counted unit: the units done drawn as solid glazed storeys and the units still planned as an open frame above them, with a tower crane beside the least complete tower. Use for whole-unit progress against a plan: product build-outs counted in features, hiring plans counted in hires, migration programmes counted in services, store openings.
Give the unit the counts share, in the plural (features, hires, services), at most ${LIMITS.unit} characters. Give the towers in the request's order, each with a name of 1 to ${LIMITS.name} characters, its actualCount (whole units done, 0 or more) and plannedCount (whole units in the plan, 1 to ${LIMITS.planned}, never less than actualCount), and a description of 1 to ${LIMITS.description} characters noting what is next or what holds it up. At least one tower must be unfinished. Counts come only from the request; never invent numbers.
${presentationInstruction("that names the programme")}`;

const towerProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  actualCount: { type: "integer", minimum: 0, maximum: LIMITS.planned, description: "Whole units done." },
  plannedCount: { type: "integer", minimum: 1, maximum: LIMITS.planned, description: "Whole units in the plan, at least actualCount." },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    towers: { type: "array", minItems: LIMITS.towers.min, maxItems: LIMITS.towers.max, items: { type: "object", additionalProperties: false, properties: towerProperties, required: ["name", "actualCount", "plannedCount", "description"] } },
  },
  required: ["unit", "towers"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function wholeCount(value, field, { min, max }) {
  if (!Number.isInteger(value) || value < min || value > max) throw new TypeError(`${field} must be a whole number from ${min} to ${max}`);
  return value;
}

function validTower(tower, index) {
  const path = `towers[${index}]`;
  requireKnownFields(tower, path, towerProperties);
  const plannedCount = wholeCount(tower.plannedCount, `${path}.plannedCount`, { min: 1, max: LIMITS.planned });
  const actualCount = wholeCount(tower.actualCount, `${path}.actualCount`, { min: 0, max: plannedCount });
  return {
    name: requiredText(tower.name, `${path}.name`, { max: LIMITS.name }), actualCount, plannedCount,
    description: requiredText(tower.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const unit = requiredText(value.unit, "unit", { max: LIMITS.unit });
  const towers = requireList(value.towers, "towers", { ...LIMITS.towers, noun: "towers" }).map(validTower);
  requireDistinctText(towers.map((tower) => tower.name), "tower names");
  if (towers.every((tower) => tower.actualCount === tower.plannedCount)) throw new TypeError("At least one tower must have actualCount under plannedCount");
  return { ...presentationText(value), unit, towers };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutScaffoldTowers(parameters, measureText, options);
  return { body: React.createElement(ScaffoldTowersBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
