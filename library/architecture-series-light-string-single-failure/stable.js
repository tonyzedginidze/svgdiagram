import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { SeriesLightStringBody, layoutSeriesLightString } from "./architecture-series-light-string-single-failure.jsx";

export const id = "architecture-series-light-string-single-failure";

const LIMITS = Object.freeze({ services: { min: 4, max: 8 }, name: 22, heading: 24 });
const STATUSES = Object.freeze(["up", "down"]);

export const systemInstruction = `Show ${LIMITS.services.min} to ${LIMITS.services.max} parts of one serial chain as the glass bulbs of a light string wired in series from a plug: every part up to the first one that is down is lit, the part that is down hangs cracked, and every part after it is dark because nothing reaches it, so one failure visibly darkens the rest of the string. Use for single points of failure in a call chain, a request path through services, a sequential approval or supply chain, or a pipeline whose stages each depend on the previous one.
Give startLabel, 1 to ${LIMITS.heading} characters, naming what enters the chain at the plug, such as Checkout request. Give reachedLabel, fragileLabel and atRiskLabel, each 1 to ${LIMITS.heading} characters and distinct, naming in the request's terms the parts that are reached and working (such as Responding), the parts that are down (such as Down), and the parts left dark after the first one down (such as Never reached). Give services in the order the chain reaches them, each with a distinct name of 1 to ${LIMITS.name} characters and status "up" or "down" exactly as the request states it. Which parts are dark is derived from the first part that is down; never mark a part down that the request does not say failed, and never invent numbers.
${presentationInstruction("that names the chain and its failure")}`;

const serviceProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  status: { type: "string", enum: [...STATUSES] },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    startLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    reachedLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    fragileLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    atRiskLabel: { type: "string", minLength: 1, maxLength: LIMITS.heading },
    services: {
      type: "array", minItems: LIMITS.services.min, maxItems: LIMITS.services.max,
      items: { type: "object", additionalProperties: false, properties: serviceProperties, required: ["name", "status"] },
    },
  },
  required: ["startLabel", "reachedLabel", "fragileLabel", "atRiskLabel", "services"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
};

function validService(service, index) {
  const path = `services[${index}]`;
  requireKnownFields(service, path, serviceProperties);
  if (!STATUSES.includes(service.status)) throw new TypeError(`${path}.status must be "up" or "down"`);
  return { name: requiredText(service.name, `${path}.name`, { max: LIMITS.name }), status: service.status };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const services = requireList(value.services, "services", { ...LIMITS.services, noun: "services" }).map(validService);
  requireDistinctText(services.map((service) => service.name), "service names");
  const [startLabel, reachedLabel, fragileLabel, atRiskLabel] = ["startLabel", "reachedLabel", "fragileLabel", "atRiskLabel"].map((key) => requiredText(value[key], key, { max: LIMITS.heading }));
  requireDistinctText([reachedLabel, fragileLabel, atRiskLabel], "reachedLabel, fragileLabel and atRiskLabel");
  return { ...presentationText(value), startLabel, reachedLabel, fragileLabel, atRiskLabel, services };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutSeriesLightString(parameters, measureText, options);
  return { body: React.createElement(SeriesLightStringBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
