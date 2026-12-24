import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredText, sumAmounts,
} from "svgdiagram-ai/kit";
import { PipeManifoldBody, layoutPipeManifold } from "./chart-pipe-manifold-proportional-feeds.jsx";

export const id = "chart-pipe-manifold-proportional-feeds";

// A source thinner than one part in minShareOf of the total draws as a hairline pipe.
const LIMITS = Object.freeze({ parts: { min: 3, max: 6 }, name: 22, prefix: 3, suffix: 12, totalLabel: 24, minShareOf: 25 });

export const systemInstruction = `Show ${LIMITS.parts.min} to ${LIMITS.parts.max} sources feeding one shared total as a pipe manifold: each source is an open hopper on a branch pipe whose diameter is drawn to scale with its amount, the branches join one header pipe that widens at every join to the running total, and the header ends in an outlet labeled with the derived total. Use for lead sources filling a sales pipeline, data feeds loading a warehouse, hiring channels filling a candidate pool or donation channels funding a campaign.
Give parts in the supplied order, each with a distinct name of 1 to ${LIMITS.name} characters and a finite value above zero; every value is in one common quantity and unit, and each is at least 1/${LIMITS.minShareOf} of their sum. Give totalLabel, 1 to ${LIMITS.totalLabel} characters, naming what the sources fill together. Optional prefix of 1 to ${LIMITS.prefix} characters is the common currency marker; optional suffix of 1 to ${LIMITS.suffix} characters is the common unit or magnitude. Values come only from the request; never invent, round or estimate numbers, and never add an Other source.
${presentationInstruction("that names the shared total")}`;

const partProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  value: { type: "number", exclusiveMinimum: 0 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    prefix: { type: "string", minLength: 1, maxLength: LIMITS.prefix },
    suffix: { type: "string", minLength: 1, maxLength: LIMITS.suffix },
    totalLabel: { type: "string", minLength: 1, maxLength: LIMITS.totalLabel },
    parts: { type: "array", minItems: LIMITS.parts.min, maxItems: LIMITS.parts.max, items: { type: "object", additionalProperties: false, properties: partProperties, required: ["name", "value"] } },
  },
  required: ["totalLabel", "parts"],
};

export const options = Object.fromEntries(["colors", "palette", "typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validPart(part, index) {
  const path = `parts[${index}]`;
  requireObject(part, path);
  requireKnownFields(part, path, partProperties);
  if (!Number.isFinite(part.value) || part.value <= 0) throw new TypeError(`${path}.value must be a finite number above zero`);
  return { name: requiredText(part.name, `${path}.name`, { max: LIMITS.name }), value: part.value };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const parts = requireList(value.parts, "parts", { ...LIMITS.parts, noun: "sources" }).map(validPart);
  requireDistinctText(parts.map((part) => part.name), "source names");
  const total = sumAmounts(parts.map((part) => part.value));
  if (!Number.isFinite(total)) throw new TypeError("parts must add up to a finite total; give every value in a common larger unit or magnitude");
  parts.forEach((part, index) => {
    if (part.value * LIMITS.minShareOf < total) throw new TypeError(`parts[${index}].value is under 1/${LIMITS.minShareOf} of the total, too thin to draw as a pipe at the shared scale`);
  });
  const fields = {};
  for (const key of ["prefix", "suffix"]) {
    const text = optionalText(value[key], key, { max: LIMITS[key] });
    if (text !== undefined) fields[key] = text;
  }
  return { ...presentationText(value), ...fields, totalLabel: requiredText(value.totalLabel, "totalLabel", { max: LIMITS.totalLabel }), parts };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPipeManifold(parameters, measureText, options, localize);
  return { body: React.createElement(PipeManifoldBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
