import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { SpinningPlatesBody, layoutSpinningPlates } from "./framework-spinning-plates-tilt-attention.jsx";

export const id = "framework-spinning-plates-tilt-attention";

const LIMITS = Object.freeze({ plates: { min: 3, max: 6 }, name: 24, description: 60, unit: 12, valueLabel: 32, maximum: 100000 });

export const systemInstruction = `Show ${LIMITS.plates.min} to ${LIMITS.plates.max} things kept going at once as solid plates spinning on equal flexible poles. Each plate tilts in proportion to its value on one shared scale: level at 0, steepest at the maximum, about to fall. Use for neglect or risk across concurrent work: days since each account was contacted, weeks since a project was reviewed, a risk score per workstream, hours since each system was checked.
Give the plates in the request's order, each with a name of 1 to ${LIMITS.name} characters, a value from 0 to maximum, and a description of 1 to ${LIMITS.description} characters saying specifically why it stands where it does. maximum (greater than 0, at most ${LIMITS.maximum}) is the value at which a plate falls, taken from the request. unit (1 to ${LIMITS.unit} characters, such as days or points) is the values' unit, and valueLabel (1 to ${LIMITS.valueLabel} characters) names what they measure, such as Days since last attention. Take every value and the maximum from the request; never invent or estimate a number.
${presentationInstruction("that names what is being kept in motion")}`;

const plateProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  value: { type: "number", minimum: 0, maximum: LIMITS.maximum },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    plates: {
      type: "array", minItems: LIMITS.plates.min, maxItems: LIMITS.plates.max,
      items: { type: "object", additionalProperties: false, properties: plateProperties, required: ["name", "value", "description"] },
    },
    maximum: { type: "number", exclusiveMinimum: 0, maximum: LIMITS.maximum },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
  },
  required: ["plates", "maximum", "unit", "valueLabel"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing", "colors", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validPlate(plate, index, maximum) {
  const path = `plates[${index}]`;
  requireObject(plate, path);
  requireKnownFields(plate, path, plateProperties);
  return {
    name: requiredText(plate.name, `${path}.name`, { max: LIMITS.name }),
    value: requiredNumber(plate.value, `${path}.value`, { min: 0, max: maximum }),
    description: requiredText(plate.description, `${path}.description`, { max: LIMITS.description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const maximum = requiredNumber(value.maximum, "maximum", { min: 0, max: LIMITS.maximum });
  if (maximum === 0) throw new TypeError("maximum must be greater than 0: the value at which a plate falls");
  const plates = requireList(value.plates, "plates", { ...LIMITS.plates, noun: "plates" }).map((plate, index) => validPlate(plate, index, maximum));
  requireDistinctText(plates.map((plate) => plate.name), "plate names");
  return {
    ...presentationText(value),
    plates,
    maximum,
    unit: requiredText(value.unit, "unit", { max: LIMITS.unit }),
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSpinningPlates(parameters, measureText, options, localize);
  return { body: React.createElement(SpinningPlatesBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
