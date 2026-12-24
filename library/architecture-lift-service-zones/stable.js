import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireDistinctText, requireKnownFields, requireList, requiredExactText, requiredText,
} from "svgdiagram-ai/kit";
import { LiftServiceZonesBody, layoutLiftServiceZones } from "./architecture-lift-service-zones.jsx";

const LEVEL_COUNT = { min: 2, max: 8, noun: "levels" };
const CAR_COUNT = { min: 1, max: 3, noun: "lift cars" };
const STOP_MIN = 2;
const LEVEL_NAME_LENGTH = 14;
const CAR_NAME_LENGTH = 20;
const levelName = { type: "string", minLength: 1, maxLength: LEVEL_NAME_LENGTH };
const carFields = {
  name: { type: "string", minLength: 1, maxLength: CAR_NAME_LENGTH },
  stops: { type: "array", minItems: STOP_MIN, maxItems: LEVEL_COUNT.max, items: levelName },
};

export const id = "architecture-lift-service-zones";
export const systemInstruction = "This diagram shows lift service across aligned building decks and finds the direct cars and one-transfer options for a selected journey. Use it for a building, venue or parking structure with explicit stopping patterns. " +
  `Supply ${LEVEL_COUNT.min}–${LEVEL_COUNT.max} distinct level names (up to ${LEVEL_NAME_LENGTH} characters) in bottom-to-top order, and ${CAR_COUNT.min}–${CAR_COUNT.max} named lift cars or banks (up to ${CAR_NAME_LENGTH} characters per name). Each car has a complete list of at least ${STOP_MIN} exact served levels in floor order and can travel among those stops. Supply two distinct exact level names in from and to. Direct cars and one-transfer journeys are derived, excluding transfers at the trip endpoints. Use only supplied floors, cars and stops. Do not infer operating status, wait times, accessibility, floor heights or paths requiring multiple transfers. ${presentationInstruction("that names the building and the selected trip")}`;

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    levels: { type: "array", minItems: LEVEL_COUNT.min, maxItems: LEVEL_COUNT.max, items: levelName },
    cars: {
      type: "array",
      minItems: CAR_COUNT.min,
      maxItems: CAR_COUNT.max,
      items: { type: "object", additionalProperties: false, properties: carFields, required: ["name", "stops"] },
    },
    from: levelName,
    to: levelName,
  },
  required: ["levels", "cars", "from", "to"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const floorName = (value, field) => requiredExactText(value, field, { max: LEVEL_NAME_LENGTH });
  const levels = requireList(input.levels, "levels", LEVEL_COUNT).map((value, i) => floorName(value, `levels[${i}]`));
  const levelPositions = new Map(levels.map((name, i) => [name, i]));
  if (levelPositions.size !== levels.length) throw new TypeError("Level names must be unique exact values");
  const from = floorName(input.from, "from");
  const to = floorName(input.to, "to");
  if (from === to || !levelPositions.has(from) || !levelPositions.has(to)) {
    throw new TypeError("The trip must name two different supplied levels");
  }
  const cars = requireList(input.cars, "cars", CAR_COUNT).map((item, i) => {
    const field = `cars[${i}]`;
    requireKnownFields(item, field, carFields);
    const name = requiredText(item.name, `${field}.name`, { max: CAR_NAME_LENGTH });
    const stops = requireList(item.stops, `${field}.stops`, { min: STOP_MIN, max: levels.length, noun: "stop names" })
      .map((value, j) => floorName(value, `${field}.stops[${j}]`));
    if (stops.some((stop) => !levelPositions.has(stop))) throw new TypeError(`${field} must name exact supplied floors`);
    if (stops.some((stop, j) => j > 0 && levelPositions.get(stop) <= levelPositions.get(stops[j - 1]))) {
      throw new TypeError(`${field} stops must follow supplied floor order without repetition`);
    }
    return { name, stops };
  });
  requireDistinctText(cars.map(({ name }) => name), "lift car names");
  return { ...presentationText(input), levels, cars, from, to };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutLiftServiceZones(parameters, measureText, options, localize);
  return { body: React.createElement(LiftServiceZonesBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
