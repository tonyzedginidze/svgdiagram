import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalText,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireAllOrNone,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredText,
  sumAmounts,
} from "svgdiagram-ai/kit";
import { ConeRingBody, layoutConeRing } from "./hub-cone-core-sector-ring.jsx";

export const id = "hub-cone-core-sector-ring";

const LIMITS = Object.freeze({ satellites: { min: 3, max: 6 }, title: 28, description: 64, measurementLabel: 40, unit: 24 });

export const systemInstruction = `Show one core and ${LIMITS.satellites.min} to ${LIMITS.satellites.max} components that serve it as a projected cone rising from a ring of sector blocks: the cone is the hub, each sector one satellite, the first at the back and the rest clockwise in supplied order, each with a leader to its label beside the ring. Use for a strategy and its enabling programs, a platform and its products, a mission and its workstreams, or a budget and where it goes.
Give the hub a title of 1 to ${LIMITS.title} characters. Add its description, up to ${LIMITS.description} characters, when the request gives more context for the goal. Give the satellites in supplied order, each with a title up to ${LIMITS.title} characters and a description up to ${LIMITS.description} characters saying what that component does for the core.
When a single quantity such as budget, headcount or hours has one supplied positive amount per component, give each satellite its exact value, and give measurement with a label of up to ${LIMITS.measurementLabel} characters and the shared unit when supplied, up to ${LIMITS.unit} characters (for example EUR million, Mio. EUR/Jahr, or hours). Each sector's arc is its exact share of the total. In the qualitative case, omit measurement and all satellite values; the arcs are equal and do not encode amounts, ranks or order. Keep supplied order and exact values; never invent numbers, percentages, amounts or dates.
${presentationInstruction("that names the core and its components")}`;

const hubProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};
const satelliteProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  value: { type: "number", exclusiveMinimum: 0 },
};
const measurementProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.measurementLabel },
  unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: { type: "object", additionalProperties: false, properties: hubProperties, required: ["title"] },
    satellites: {
      type: "array",
      minItems: LIMITS.satellites.min,
      maxItems: LIMITS.satellites.max,
      items: { type: "object", additionalProperties: false, properties: satelliteProperties, required: ["title", "description"] },
    },
    measurement: { type: "object", additionalProperties: false, properties: measurementProperties, required: ["label"] },
  },
  required: ["hub", "satellites"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validSatellite(satellite, index) {
  const path = `satellites[${index}]`;
  requireObject(satellite, path);
  requireKnownFields(satellite, path, satelliteProperties);
  if (satellite.value !== undefined && (typeof satellite.value !== "number" || !Number.isFinite(satellite.value) || satellite.value <= 0)) {
    throw new TypeError(`${path}.value must be a finite number above zero`);
  }
  return {
    title: requiredText(satellite.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(satellite.description, `${path}.description`, { max: LIMITS.description }),
    ...(satellite.value !== undefined && { value: satellite.value }),
  };
}

function validMeasurement(measurement, satellites) {
  if (satellites[0].value === undefined) {
    if (measurement !== undefined) throw new TypeError("Give measurement only with a value for every satellite");
    return undefined;
  }
  requireKnownFields(measurement, "measurement", measurementProperties);
  const unit = optionalUnit(measurement.unit, "measurement.unit", { max: LIMITS.unit });
  if (!Number.isFinite(sumAmounts(satellites.map((satellite) => satellite.value)))) throw new TypeError("satellite values must total a finite number; give them in a larger unit");
  return {
    label: requiredText(measurement.label, "measurement.label", { max: LIMITS.measurementLabel }),
    ...(unit !== undefined && { unit }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  requireObject(value.hub, "hub");
  requireKnownFields(value.hub, "hub", hubProperties);
  const hubDescription = optionalText(value.hub.description, "hub.description", { max: LIMITS.description });
  const hub = { title: requiredText(value.hub.title, "hub.title", { max: LIMITS.title }), ...(hubDescription !== undefined && { description: hubDescription }) };
  const satellites = requireList(value.satellites, "satellites", { ...LIMITS.satellites, noun: "satellites" }).map(validSatellite);
  requireAllOrNone(satellites, "value", "Give a value for every satellite or for none");
  requireDistinctText([hub.title, ...satellites.map((satellite) => satellite.title)], "hub and satellite titles");
  const measurement = validMeasurement(value.measurement, satellites);
  return {
    ...presentationText(value),
    hub,
    satellites,
    ...(measurement !== undefined && { measurement }),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutConeRing(parameters, measureText, options, localize);
  return { body: React.createElement(ConeRingBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
