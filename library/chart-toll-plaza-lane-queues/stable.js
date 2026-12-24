import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireChoice, requireDistinctText, requireKnownFields, requireList,
  requiredIcon, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { TIME_UNITS, TollPlazaBody, layoutTollPlaza } from "./chart-toll-plaza-lane-queues.jsx";

export const id = "chart-toll-plaza-lane-queues";

const LIMITS = Object.freeze({ lanes: { min: 3, max: 6 }, name: 14, unit: 14, markValue: 1e9, cars: 10 });

export const systemInstruction = `Show items waiting at ${LIMITS.lanes.min} to ${LIMITS.lanes.max} parallel service points as a toll plaza: one lane per service point, each with its own booth and a sign giving how many items it handles per time unit, its waiting items queued behind the stop line as cars, one car for the same number of items in every lane (a shorter car holds the remainder), and the wait the queue implies (waiting divided by the rate, derived) painted behind each queue. The lane with the longest wait is highlighted. Use for support requests by channel, checkout counters, loading docks by carrier, review queues by team or call-centre skills.
Give unit, the plural noun for the items (1 to ${LIMITS.unit} characters, such as requests or orders); timeUnit, the period the rates are given per, one of ${TIME_UNITS.join(", ")}; markValue, the whole number of items one car stands for, chosen so no lane needs more than ${LIMITS.cars} cars; lanes, in the request's order, each with name (1 to ${LIMITS.name} characters, distinct), icon (a Tabler icon such as tabler:phone, tabler:message-circle, tabler:mail or tabler:robot, or the thesvg-color logo of a named product), queue, the supplied whole number of items waiting (0 or more), and capacity, the supplied number of items that lane handles per timeUnit (more than 0). Use only supplied numbers; never invent, estimate or round them.
${presentationInstruction("that names the queues and where they wait")}`;

const laneProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  icon: { type: "string", minLength: 1, maxLength: 64, description: "Tabler icon id, or a thesvg-color logo for a named product." },
  queue: { type: "integer", minimum: 0, description: "Supplied whole number of items waiting in this lane." },
  capacity: { type: "number", exclusiveMinimum: 0, description: "Supplied number of items this lane handles per timeUnit." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Plural noun for the items." },
    timeUnit: { type: "string", enum: TIME_UNITS, description: "Period the rates are given per." },
    markValue: { type: "integer", minimum: 1, maximum: LIMITS.markValue, description: `Items one car stands for, so no lane needs more than ${LIMITS.cars} cars.` },
    lanes: {
      type: "array", minItems: LIMITS.lanes.min, maxItems: LIMITS.lanes.max,
      items: { type: "object", additionalProperties: false, properties: laneProperties, required: ["name", "icon", "queue", "capacity"] },
    },
  },
  required: ["unit", "timeUnit", "markValue", "lanes"],
};

export const options = {
  accent: { type: "color", label: "Longest-wait accent", optional: true },
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validLane(lane, path, markValue) {
  requireKnownFields(lane, path, laneProperties);
  const queue = requiredNumber(lane.queue, `${path}.queue`, { min: 0, integer: true });
  const cars = Math.ceil(queue / markValue);
  if (cars > LIMITS.cars) throw new TypeError(`${path}.queue ${queue} needs ${cars} cars at ${markValue} per car; choose a markValue that gives at most ${LIMITS.cars}`);
  return {
    name: requiredText(lane.name, `${path}.name`, { max: LIMITS.name }),
    icon: requiredIcon(lane.icon, `${path}.icon`),
    queue,
    capacity: requiredNumber(lane.capacity, `${path}.capacity`, { min: Number.MIN_VALUE }),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const markValue = requiredNumber(value.markValue, "markValue", { min: 1, max: LIMITS.markValue, integer: true });
  const lanes = requireList(value.lanes, "lanes", { ...LIMITS.lanes, noun: "lanes" }).map((lane, index) => validLane(lane, `lanes[${index}]`, markValue));
  requireDistinctText(lanes.map((lane) => lane.name), "lane names");
  return {
    ...presentationText(value),
    unit: requiredText(value.unit, "unit", { max: LIMITS.unit }),
    timeUnit: requireChoice(value.timeUnit, "timeUnit", TIME_UNITS),
    markValue,
    lanes,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutTollPlaza(parameters, measureText, options, localize);
  return { body: React.createElement(TollPlazaBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
