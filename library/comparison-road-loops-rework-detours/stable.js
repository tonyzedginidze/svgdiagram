import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalUnit, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { RoadLoopsBody, layoutRoadLoops } from "./comparison-road-loops-rework-detours.jsx";

export const id = "comparison-road-loops-rework-detours";

const LIMITS = Object.freeze({ routes: { min: 2, max: 5 }, loopCount: 4, name: 28, description: 64, startLabel: 24, endLabel: 24, valueLabel: 24, unit: 12 });

export const systemInstruction = `Show ${LIMITS.routes.min} to ${LIMITS.routes.max} alternative routes through the same work as parallel solid roads from one shared start line to one shared end line: exactly one direct route runs straight, and every other road ties itself into one loop, with an overpass where it crosses itself, for each time that route goes back over the same ground. Beside each road its multiple of the direct route's value is derived. Use for process variants with rework rounds, approval chains with resubmissions, customer journeys with repeat contacts, or delivery paths with re-handoffs.
Give startLabel (1 to ${LIMITS.startLabel} characters) naming where every route begins and endLabel (1 to ${LIMITS.endLabel} characters) naming where they all finish. Give the routes from back to front, each with a name of 1 to ${LIMITS.name} characters, loopCount as a whole number from 0 to ${LIMITS.loopCount} counting its supplied repeats (rework rounds, resubmissions, repeat contacts), its value as a number greater than zero, and a description of 1 to ${LIMITS.description} characters saying specifically why it loops or why it does not. Exactly one route has loopCount 0: the direct route every other value is compared with.
valueLabel (1 to ${LIMITS.valueLabel} characters) names what the values measure, such as Lead time or Cost per case; all values share one optional unit of 1 to ${LIMITS.unit} characters, such as days. Loop size and road length are schematic; only the loop count and the supplied values carry meaning. Never invent numbers or counts: every value and loopCount comes from the request.
${presentationInstruction("that names the work and what the routes compare")}`;

const routeProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  loopCount: { type: "integer", minimum: 0, maximum: LIMITS.loopCount },
  value: { type: "number", exclusiveMinimum: 0 },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    startLabel: { type: "string", minLength: 1, maxLength: LIMITS.startLabel },
    endLabel: { type: "string", minLength: 1, maxLength: LIMITS.endLabel },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    routes: {
      type: "array", minItems: LIMITS.routes.min, maxItems: LIMITS.routes.max,
      items: { type: "object", additionalProperties: false, properties: routeProperties, required: ["name", "loopCount", "value", "description"] },
    },
  },
  required: ["startLabel", "endLabel", "valueLabel", "routes"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  accent: { type: "color", label: "Lines and flags", optional: true },
};

function validRoute(route, index) {
  const field = `routes[${index}]`;
  requireObject(route, field);
  requireKnownFields(route, field, routeProperties);
  const value = requiredNumber(route.value, `${field}.value`);
  if (value <= 0) throw new TypeError(`${field}.value must be greater than zero`);
  return {
    name: requiredText(route.name, `${field}.name`, { max: LIMITS.name }),
    loopCount: requiredNumber(route.loopCount, `${field}.loopCount`, { min: 0, max: LIMITS.loopCount, integer: true }),
    value,
    description: requiredText(route.description, `${field}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const routes = requireList(value.routes, "routes", { ...LIMITS.routes, noun: "routes" }).map(validRoute);
  requireDistinctText(routes.map((route) => route.name), "routes[].name");
  const direct = routes.filter((route) => route.loopCount === 0).length;
  if (direct !== 1) throw new TypeError(`Exactly one route must have loopCount 0 as the direct route; ${direct} do`);
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  return {
    ...presentationText(value),
    startLabel: requiredText(value.startLabel, "startLabel", { max: LIMITS.startLabel }),
    endLabel: requiredText(value.endLabel, "endLabel", { max: LIMITS.endLabel }),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    ...(unit !== undefined && { unit }),
    routes,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRoadLoops(parameters, measureText, options, localize);
  return { body: React.createElement(RoadLoopsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
