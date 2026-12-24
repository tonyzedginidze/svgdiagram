import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  matrixAxisSchema,
  presentationInstruction,
  presentationText,
  requireChoice,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredText,
  validateMatrixAxis,
} from "svgdiagram-ai/kit";
import { KANO_KIND_IDS, KanoBody, layoutKano } from "./framework-kano-three-curves-classified-features.jsx";

export const id = "framework-kano-three-curves-classified-features";

const LIMITS = Object.freeze({ features: { min: 4, max: 12 }, perKind: 4, label: 24, kindName: 20, kindDescription: 40 });

export const systemInstruction = `Show a Kano model: an implementation axis (absent to fully implemented) and a satisfaction axis (dissatisfied to delighted) carrying three fixed schematic curves, must-be (expected: its absence dissatisfies, its presence only reaches neutral), performance (satisfaction rises with implementation) and attractive (unexpected: its presence delights, its absence does not dissatisfy), with the neutral line for indifferent features, and features placed on the curve of their class. It suits classifying product features, service attributes, onboarding steps, store amenities, benefits or experience details by how their presence affects satisfaction.
Give features: ${LIMITS.features.min}–${LIMITS.features.max} records, each with label, the feature in 1–${LIMITS.label} characters, and kind, its class: must-be, performance, attractive or indifferent (no effect on satisfaction either way). At most ${LIMITS.perKind} features share one kind. Take each classification from the request or from well-established knowledge of the subject; never invent survey results, scores or percentages. Numbered feature keys link every plotted mark to its complete name beside its class. The numbers identify source records, never rank. Features of one kind sit evenly spaced along their curve in the order given, so their positions are schematic and show class only, not implementation or satisfaction levels.
Give xAxis, the implementation axis, and yAxis, the satisfaction axis, each with label (1–24 characters, such as Implementation and Satisfaction) and its low and high ends (1–20 characters each, such as Absent and Fully implemented, and Dissatisfied and Delighted), all in the request's language.
Give kinds: exactly four records, one per kind (must-be, performance, attractive, indifferent), each with kind, name, the class's name in 1–${LIMITS.kindName} characters (such as Must-be, Performance, Attractive and Indifferent), and description, what the class means in 1–${LIMITS.kindDescription} characters (such as Expected; absence dissatisfies), in the request's language. Names are distinct. When the request is a made-up example, say so briefly in the subtext; never label the request's own classification as fictional. ${presentationInstruction("that names the classified product or service")}`;

const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const FEATURE_PROPERTIES = Object.freeze({ label: text(LIMITS.label), kind: { type: "string", enum: KANO_KIND_IDS } });
const KIND_PROPERTIES = Object.freeze({ kind: { type: "string", enum: KANO_KIND_IDS }, name: text(LIMITS.kindName), description: text(LIMITS.kindDescription) });
const AXIS_SCHEMA = Object.freeze({ ...matrixAxisSchema(), additionalProperties: false });
const PARAMETER_PROPERTIES = Object.freeze({
  ...STABLE_RESPONSE_PROPERTIES,
  features: {
    type: "array",
    minItems: LIMITS.features.min,
    maxItems: LIMITS.features.max,
    items: { type: "object", additionalProperties: false, properties: FEATURE_PROPERTIES, required: ["label", "kind"] },
  },
  xAxis: AXIS_SCHEMA,
  yAxis: AXIS_SCHEMA,
  kinds: {
    type: "array",
    minItems: KANO_KIND_IDS.length,
    maxItems: KANO_KIND_IDS.length,
    items: { type: "object", additionalProperties: false, properties: KIND_PROPERTIES, required: ["kind", "name", "description"] },
  },
});

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: PARAMETER_PROPERTIES,
  required: ["features", "xAxis", "yAxis", "kinds"],
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

function validFeature(feature, index) {
  const field = `features[${index}]`;
  requireKnownFields(feature, field, FEATURE_PROPERTIES);
  return {
    label: requiredText(feature.label, `${field}.label`, { max: LIMITS.label }),
    kind: requireChoice(feature.kind, `${field}.kind`, KANO_KIND_IDS),
  };
}

function validKind(kind, index) {
  const field = `kinds[${index}]`;
  requireKnownFields(kind, field, KIND_PROPERTIES);
  return {
    kind: requireChoice(kind.kind, `${field}.kind`, KANO_KIND_IDS),
    name: requiredText(kind.name, `${field}.name`, { max: LIMITS.kindName }),
    description: requiredText(kind.description, `${field}.description`, { max: LIMITS.kindDescription }),
  };
}

function validAxis(axis, field) {
  requireKnownFields(axis, field, AXIS_SCHEMA.properties);
  return validateMatrixAxis(axis, field);
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", PARAMETER_PROPERTIES);
  requireList(value.features, "features", { ...LIMITS.features, noun: "features" });
  const features = value.features.map(validFeature);
  requireDistinctText(features.map((feature) => feature.label), "features[].label");
  for (const kind of KANO_KIND_IDS) {
    if (features.filter((feature) => feature.kind === kind).length > LIMITS.perKind) {
      throw new TypeError(`At most ${LIMITS.perKind} features can have kind ${kind}; merge related ones or keep the most important`);
    }
  }
  requireList(value.kinds, "kinds", { min: KANO_KIND_IDS.length, max: KANO_KIND_IDS.length, noun: "kinds, one per Kano class" });
  const kinds = value.kinds.map(validKind);
  const missing = KANO_KIND_IDS.filter((kind) => !kinds.some((record) => record.kind === kind));
  if (missing.length) throw new TypeError(`kinds must name every Kano class once; missing ${missing.join(", ")}`);
  requireDistinctText(kinds.map((kind) => kind.name), "kinds[].name");
  return {
    ...presentationText(value),
    features,
    xAxis: validAxis(value.xAxis, "xAxis"),
    yAxis: validAxis(value.yAxis, "yAxis"),
    kinds,
  };
}

export function render({ title, subtext, ...model }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutKano(model, measureText, options, localize);
  return {
    body: React.createElement(KanoBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
