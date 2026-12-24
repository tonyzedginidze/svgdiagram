import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireChoice, requireDistinctText,
  requireKnownFields, requireList, requireObject, requiredExactText, requiredNumber, requiredText, validPeriods,
} from "svgdiagram-ai/kit";
import { RailYardBody, layoutRailYard } from "./chart-rail-yard-deploy-cars.jsx";

export const id = "chart-rail-yard-deploy-cars";

const LIMITS = Object.freeze({ periods: [5, 7], period: 10, lanes: [3, 6], lane: 20, events: [0, 40], count: 10, label: 16, countLabel: 24 });
export const EVENT_KINDS = Object.freeze(["positive", "negative"]);

const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const eventProperties = {
  lane: text(LIMITS.lane),
  period: text(LIMITS.period),
  count: { type: "integer", minimum: 1, maximum: LIMITS.count },
  kind: { type: "string", enum: EVENT_KINDS },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    periods: { type: "array", minItems: LIMITS.periods[0], maxItems: LIMITS.periods[1], items: text(LIMITS.period) },
    lanes: { type: "array", minItems: LIMITS.lanes[0], maxItems: LIMITS.lanes[1], items: text(LIMITS.lane) },
    positiveLabel: text(LIMITS.label),
    negativeLabel: text(LIMITS.label),
    countLabel: text(LIMITS.countLabel),
    totalLabel: text(LIMITS.label),
    events: {
      type: "array", minItems: LIMITS.events[0], maxItems: LIMITS.events[1],
      items: { type: "object", additionalProperties: false, properties: eventProperties, required: Object.keys(eventProperties) },
    },
  },
  required: ["periods", "lanes", "positiveLabel", "negativeLabel", "countLabel", "totalLabel", "events"],
};

export const systemInstruction = `Draw discrete batches per lane across the periods of one window as a projected rail yard: one parallel track per lane on one shared period axis, each event a solid railcar standing in its period, its length its exact count on one common scale with one panel per unit, colored by its supplied outcome. Suitable for deployments per team in a week, shipments per depot, production runs per line or releases per product. Give periods: 5 to 7 distinct short labels up to 10 characters in time order, such as weekdays. Give lanes: 3 to 6 distinct names up to 20 characters, one per track, in the request's order. Give positiveLabel and negativeLabel, distinct names up to 16 characters for the two outcomes, such as Succeeded and Rolled back. Give countLabel up to 24 characters naming what one panel counts, such as Changes per deploy, and totalLabel up to 16 characters naming the derived number of events per lane, such as Deploys. Give events, 0 to 40, each with lane and period copied exactly from lanes and periods, count a whole number from 1 to 10, and kind positive or negative from the request's own outcome. Events in one lane and period stand in the supplied order, which is not a time of day. Totals, negative counts and shares are derived; never supply them. Never invent events, counts, outcomes or periods; a lane with no events stays an empty track. ${presentationInstruction("that names the lanes and the window")}`;

export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const periods = validPeriods(value.periods, { min: LIMITS.periods[0], max: LIMITS.periods[1], maxLength: LIMITS.period });
  requireDistinctText(periods, "periods");
  const lanes = requireList(value.lanes, "lanes", { min: LIMITS.lanes[0], max: LIMITS.lanes[1], noun: "lanes" })
    .map((lane, index) => requiredExactText(lane, `lanes[${index}]`, { max: LIMITS.lane }));
  requireDistinctText(lanes, "lanes");
  const positiveLabel = requiredText(value.positiveLabel, "positiveLabel", { max: LIMITS.label });
  const negativeLabel = requiredText(value.negativeLabel, "negativeLabel", { max: LIMITS.label });
  requireDistinctText([positiveLabel, negativeLabel], "outcome labels");
  const countLabel = requiredText(value.countLabel, "countLabel", { max: LIMITS.countLabel });
  const totalLabel = requiredText(value.totalLabel, "totalLabel", { max: LIMITS.label });
  const events = requireList(value.events, "events", { min: LIMITS.events[0], max: LIMITS.events[1], noun: "events" }).map((event, index) => {
    const field = `events[${index}]`;
    requireKnownFields(event, field, eventProperties);
    const lane = requiredExactText(event.lane, `${field}.lane`, { max: LIMITS.lane });
    if (!lanes.includes(lane)) throw new TypeError(`${field}.lane must be one of the lanes (${lanes.join(", ")})`);
    const period = requiredExactText(event.period, `${field}.period`, { max: LIMITS.period });
    if (!periods.includes(period)) throw new TypeError(`${field}.period must be one of the periods (${periods.join(", ")})`);
    return {
      lane, period,
      count: requiredNumber(event.count, `${field}.count`, { min: 1, max: LIMITS.count, integer: true }),
      kind: requireChoice(event.kind, `${field}.kind`, EVENT_KINDS),
    };
  });
  return { ...presentationText(value), periods, lanes, positiveLabel, negativeLabel, countLabel, totalLabel, events };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutRailYard(parameters, measureText, options, localize);
  return { body: React.createElement(RailYardBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
