import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { TelescopeHorizonsBody, layoutTelescopeHorizons } from "./roadmap-telescope-sections-horizons.jsx";

export const id = "roadmap-telescope-sections-horizons";

// shortestShare: the shortest horizon is at least 1/shortestShare of the total, so its section holds its collar.
const LIMITS = Object.freeze({ horizons: { min: 2, max: 5 }, points: { min: 1, max: 4 }, name: 16, point: 34, unit: 12, duration: { min: 1, max: 240 }, shortestShare: 24 });

export const systemInstruction = `Show ${LIMITS.horizons.min} to ${LIMITS.horizons.max} ordered planning horizons as the drawn-out sections of a spyglass, from the eyepiece (the nearest horizon) to the objective lens (the farthest), each section as long as its duration, with the horizon's points listed above it and a cumulative time scale on the stand. Use for roadmaps and plans whose horizons have unequal lengths: product roadmaps, strategy horizons, research phases, hiring waves.
Give durationUnit, the unit every duration is supplied in, as it reads after a number (1 to ${LIMITS.unit} characters, such as months, quarters or weeks). Give the horizons from nearest to farthest, each with a distinct name of 1 to ${LIMITS.name} characters (such as Now, Next, Later), a whole-number duration from ${LIMITS.duration.min} to ${LIMITS.duration.max} in that unit, and ${LIMITS.points.min} to ${LIMITS.points.max} points of 1 to ${LIMITS.point} characters naming specific work, bets or outcomes in that horizon. Durations come only from the request, never invented; each horizon must be at least 1/${LIMITS.shortestShare} of the total.
${presentationInstruction("that names the roadmap")}`;

const horizonProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  duration: { type: "integer", minimum: LIMITS.duration.min, maximum: LIMITS.duration.max },
  points: { type: "array", minItems: LIMITS.points.min, maxItems: LIMITS.points.max, items: { type: "string", minLength: 1, maxLength: LIMITS.point } },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    durationUnit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    horizons: {
      type: "array", minItems: LIMITS.horizons.min, maxItems: LIMITS.horizons.max,
      items: { type: "object", additionalProperties: false, properties: horizonProperties, required: ["name", "duration", "points"] },
    },
  },
  required: ["durationUnit", "horizons"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validHorizon(horizon, index) {
  const path = `horizons[${index}]`;
  requireKnownFields(horizon, path, horizonProperties);
  return {
    name: requiredText(horizon.name, `${path}.name`, { max: LIMITS.name }),
    duration: requiredNumber(horizon.duration, `${path}.duration`, { ...LIMITS.duration, integer: true }),
    points: requireList(horizon.points, `${path}.points`, { ...LIMITS.points, noun: "points" }).map((point, at) => requiredText(point, `${path}.points[${at}]`, { max: LIMITS.point })),
  };
}

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const horizons = requireList(value.horizons, "horizons", { ...LIMITS.horizons, noun: "horizons" }).map(validHorizon);
  requireDistinctText(horizons.map((horizon) => horizon.name), "horizon names");
  const total = horizons.reduce((sum, horizon) => sum + horizon.duration, 0);
  horizons.forEach((horizon, index) => {
    if (horizon.duration * LIMITS.shortestShare < total) throw new TypeError(`horizons[${index}].duration must be at least 1/${LIMITS.shortestShare} of the total ${total}`);
  });
  return { ...presentationText(value), durationUnit: requiredText(value.durationUnit, "durationUnit", { max: LIMITS.unit }), horizons };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutTelescopeHorizons(parameters, measureText, options);
  return { body: React.createElement(TelescopeHorizonsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
