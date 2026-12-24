import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText,
  requireKnownFields, requireList, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { OutageOverlapBody, layoutOutageOverlap } from "./operations-outage-overlap-cutaway.jsx";

export const id = "operations-outage-overlap-cutaway";
export const systemInstruction = `Put service outages on one elapsed-minute clock over a complete reporting window. Use for applications, regional services, or production stations. Give the window duration from 1 to 10080. Give 2 to 5 supplied services with distinct labels up to 20 characters. Give 0–12 outages, each with serviceId equal to its supplied service label, and start and end as whole minutes from the window start. Intervals include start and exclude end. Include supplied unaffected services. Supply an empty outage list for a window with no observed outages. Same-service intervals must not overlap. Never invent services, outage times, or durations. ${presentationInstruction("that names the reporting window")}`;
const LIMITS = Object.freeze({ duration: 10080, services: { min: 2, max: 5 }, outages: { min: 0, max: 12 }, label: 20 });
const serviceProperties = { label: { type: "string", minLength: 1, maxLength: LIMITS.label } };
const outageProperties = {
  serviceId: { type: "string", minLength: 1, maxLength: LIMITS.label },
  start: { type: "integer", minimum: 0, maximum: LIMITS.duration - 1 },
  end: { type: "integer", minimum: 1, maximum: LIMITS.duration },
};

export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    duration: { type: "integer", minimum: 1, maximum: LIMITS.duration },
    services: {
      type: "array", minItems: LIMITS.services.min, maxItems: LIMITS.services.max,
      items: { type: "object", additionalProperties: false, properties: serviceProperties, required: ["label"] },
    },
    outages: {
      type: "array", minItems: LIMITS.outages.min, maxItems: LIMITS.outages.max,
      items: { type: "object", additionalProperties: false, properties: outageProperties, required: Object.keys(outageProperties) },
    },
  },
  required: ["duration", "services", "outages"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const duration = requiredNumber(input.duration, "duration", { min: 1, max: LIMITS.duration, integer: true });
  const services = requireList(input.services, "services", { ...LIMITS.services, noun: "services" }).map((service, i) => {
    const field = `services[${i}]`;
    requireKnownFields(service, field, serviceProperties);
    return { label: requiredExactText(service.label, `${field}.label`, { max: LIMITS.label }) };
  });
  const names = services.map(({ label }) => label);
  if (new Set(names).size !== names.length) throw new TypeError("Service names must be unique exact labels");
  const outages = requireList(input.outages, "outages", { ...LIMITS.outages, noun: "outages" }).map((outage, i) => {
    const field = `outages[${i}]`;
    requireKnownFields(outage, field, outageProperties);
    const serviceId = requiredExactText(outage.serviceId, `${field}.serviceId`, { max: LIMITS.label });
    if (!names.includes(serviceId)) throw new TypeError(`${field}.serviceId must name a supplied service`);
    const start = requiredNumber(outage.start, `${field}.start`, { min: 0, max: duration - 1, integer: true });
    const end = requiredNumber(outage.end, `${field}.end`, { min: start + 1, max: duration, integer: true });
    return { serviceId, start, end };
  });
  for (const serviceId of names) {
    const intervals = outages.filter((outage) => outage.serviceId === serviceId).sort((a, b) => a.start - b.start);
    if (intervals.some((interval, i) => i && interval.start < intervals[i - 1].end)) {
      throw new TypeError(`Outages overlap on ${serviceId}`);
    }
  }
  return { ...presentationText(input), duration, services, outages };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutOutageOverlap(parameters, measureText, options, localize);
  return { body: React.createElement(OutageOverlapBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
