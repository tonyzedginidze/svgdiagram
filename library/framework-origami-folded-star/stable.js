import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredIcon, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { FoldedStarBody, SCORE, layoutFoldedStar } from "./framework-origami-folded-star.jsx";

export const id = "framework-origami-folded-star";

const LIMITS = Object.freeze({ satellites: { min: 5, max: 8 }, title: 24, description: 80, center: 28, valueLabel: 16 });

export const systemInstruction = `Show ${LIMITS.satellites.min} to ${LIMITS.satellites.max} scored factors of one topic as the folded kite points of a paper star around a center disc: each point's length beyond the star's body is the factor's score on a shared ${SCORE.min} to ${SCORE.max} scale drawn as labelled rings, with the score in a marker past its tip and a leader to its icon, title and description. Use for drivers rated by importance, capabilities rated by maturity, risks rated by severity, or criteria rated by weight.
center is the topic of 1 to ${LIMITS.center} characters. valueLabel of 1 to ${LIMITS.valueLabel} characters names what the score measures, such as Importance, Maturity or Severity. Give the factors in the order supplied; they run clockwise from the top. Each has a title of 1 to ${LIMITS.title} characters, a description of 1 to ${LIMITS.description} characters saying specifically what the factor is, one icon id: a Tabler icon that fits (such as tabler:users, tabler:coin, tabler:shield-check, tabler:rocket, tabler:headset, tabler:chart-line) or the thesvg-color logo of a named product, taking its -light variant when it has one, and value, a whole-number score from ${SCORE.min} to ${SCORE.max} taken from the request. Scores come only from the request; never invent them.
${presentationInstruction("that names the scored topic")}`;

const satelliteProperties = {
  title: { type: "string", minLength: 1, maxLength: LIMITS.title },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
  icon: { type: "string", minLength: 1, maxLength: 64 },
  value: { type: "integer", minimum: SCORE.min, maximum: SCORE.max },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    center: { type: "string", minLength: 1, maxLength: LIMITS.center },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    satellites: { type: "array", minItems: LIMITS.satellites.min, maxItems: LIMITS.satellites.max, items: { type: "object", additionalProperties: false, properties: satelliteProperties, required: Object.keys(satelliteProperties) } },
  },
  required: ["center", "valueLabel", "satellites"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validSatellite(satellite, index) {
  const path = `satellites[${index}]`;
  requireObject(satellite, path);
  requireKnownFields(satellite, path, satelliteProperties);
  return {
    title: requiredText(satellite.title, `${path}.title`, { max: LIMITS.title }),
    description: requiredText(satellite.description, `${path}.description`, { max: LIMITS.description }),
    icon: requiredIcon(satellite.icon, `${path}.icon`),
    value: requiredNumber(satellite.value, `${path}.value`, { min: SCORE.min, max: SCORE.max, integer: true }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const satellites = requireList(value.satellites, "satellites", { ...LIMITS.satellites, noun: "factors" }).map(validSatellite);
  requireDistinctText(satellites.map((satellite) => satellite.title), "factor titles");
  return {
    ...presentationText(value),
    center: requiredText(value.center, "center", { max: LIMITS.center }),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    satellites,
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutFoldedStar(parameters, measureText, options, localize);
  return { body: React.createElement(FoldedStarBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
