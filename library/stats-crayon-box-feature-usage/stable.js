import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { CrayonBoxBody, layoutCrayonBox } from "./stats-crayon-box-feature-usage.jsx";

export const id = "stats-crayon-box-feature-usage";

const LIMITS = Object.freeze({ features: { min: 6, max: 10 }, label: 22 });

export const systemInstruction = `Show ${LIMITS.features.min} to ${LIMITS.features.max} features, tools or offerings as crayons standing in an open crayon box, each worn down by the share of users that use it: an unused crayon stands at full length with a sharp tip, and a crayon used by everyone is worn away completely. Use for product features by share of active accounts, internal tools by share of staff using them, or course modules by share of students completing them.
Give the features in the order to show them, each with a label of 1 to ${LIMITS.label} characters naming it and an adoptionPercent from 0 to 100, where 1 represents 1% (62 wears the crayon down to 38% of its full length). Take every percentage from the request and never invent one.
${presentationInstruction("that names the product or set and what the percentages measure")}`;

const featureProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  adoptionPercent: { type: "number", minimum: 0, maximum: 100 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    features: {
      type: "array", minItems: LIMITS.features.min, maxItems: LIMITS.features.max,
      items: { type: "object", additionalProperties: false, properties: featureProperties, required: ["label", "adoptionPercent"] },
    },
  },
  required: ["features"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validFeature(feature, index) {
  const path = `features[${index}]`;
  requireObject(feature, path);
  requireKnownFields(feature, path, featureProperties);
  return {
    label: requiredText(feature.label, `${path}.label`, { max: LIMITS.label }),
    adoptionPercent: requiredNumber(feature.adoptionPercent, `${path}.adoptionPercent`, { min: 0, max: 100 }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const features = requireList(value.features, "features", { ...LIMITS.features, noun: "features" }).map(validFeature);
  requireDistinctText(features.map((feature) => feature.label), "feature labels");
  return { ...presentationText(value), features };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutCrayonBox(parameters, measureText, options, localize);
  return { body: React.createElement(CrayonBoxBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
