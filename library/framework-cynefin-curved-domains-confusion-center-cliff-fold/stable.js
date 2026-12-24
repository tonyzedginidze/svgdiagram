import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalText,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredText,
} from "svgdiagram-ai/kit";
import { CONFUSION, CYNEFIN_KINDS } from "./domains.js";
import { DiagramBody, layoutCynefin } from "./framework-cynefin-curved-domains-confusion-center-cliff-fold.jsx";

export const id = "framework-cynefin-curved-domains-confusion-center-cliff-fold";

const LIMITS = Object.freeze({ label: 18, practice: 30, point: 40, points: 4, confusionPoints: 2, cliff: 26, unknown: 24 });
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const entryProperties = {
  kind: { type: "string", enum: CYNEFIN_KINDS },
  label: text(LIMITS.label),
  description: text(LIMITS.practice),
  points: { type: "array", minItems: 0, maxItems: LIMITS.points, items: text(LIMITS.point) },
};

const properties = {
  entries: {
    type: "array",
    minItems: CYNEFIN_KINDS.length,
    maxItems: CYNEFIN_KINDS.length,
    items: { type: "object", additionalProperties: false, properties: entryProperties, required: ["kind", "points"] },
  },
  cliffLabel: text(LIMITS.cliff),
  unknownLabel: text(LIMITS.unknown),
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: { ...STABLE_RESPONSE_PROPERTIES, ...properties },
  required: ["entries"],
};

export const systemInstruction =
  "Show the Cynefin framework: four domains with fixed positions around a central Confusion zone, used to sort situations, " +
  "incidents, decisions or kinds of work by how cause and effect relate. Supply exactly one entry for each fixed kind: " +
  "complex (cause and effect only clear in hindsight; probe, sense, respond), complicated (cause and effect needs analysis " +
  "or expertise; sense, analyze, respond), chaotic (no perceivable cause and effect; act, sense, respond), clear (cause and " +
  `effect obvious to all; sense, categorize, respond) and confusion (not yet known which domain applies). Each entry has 0–${LIMITS.points} ` +
  `points of 1–${LIMITS.point} characters naming the supplied situations placed in that domain (confusion takes 0–${LIMITS.confusionPoints}). ` +
  "Place a situation only where the request places it or where its description plainly fits; an empty points array means " +
  "nothing was placed there, never that the domain does not apply. Optional translated labels of 1–18 characters appear " +
  "for all five entries or none; optional translated descriptions of 1–30 characters restate the practice for all four " +
  "domains or none, and confusion has no description. cliffLabel optionally names the boundary where Clear can collapse " +
  "into Chaotic, such as Complacency cliff (1–26 characters). unknownLabel optionally translates Not specified (1–24 characters). " +
  "Do not rank situations, invent responses or imply a measured score." +
  " " +
  presentationInstruction("that names what is being sorted");

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  accent: { type: "color", label: "Domain accent", optional: true },
};

function validEntry(entry, index) {
  const field = `entries[${index}]`;
  requireObject(entry, field);
  requireKnownFields(entry, field, entryProperties);
  if (!CYNEFIN_KINDS.includes(entry.kind)) throw new TypeError(`${field}.kind must be one of ${CYNEFIN_KINDS.join(", ")}`);
  const confusion = entry.kind === CONFUSION.kind;
  const max = confusion ? LIMITS.confusionPoints : LIMITS.points;
  const points = requireList(entry.points, `${field}.points`, { min: 0, max, noun: "situations" })
    .map((point, pointIndex) => requiredText(point, `${field}.points[${pointIndex}]`, { max: LIMITS.point }));
  const label = optionalText(entry.label, `${field}.label`, { max: LIMITS.label });
  const description = optionalText(entry.description, `${field}.description`, { max: LIMITS.practice });
  if (confusion && description !== undefined) throw new TypeError(`${field}.description must be left out: Confusion prescribes no practice`);
  return { kind: entry.kind, ...(label !== undefined && { label }), ...(description !== undefined && { description }), points };
}

function requireAllOrNoneOf(entries, key, count, noun) {
  const supplied = entries.filter((entry) => entry[key] !== undefined);
  if (supplied.length !== 0 && supplied.length !== count) throw new TypeError(`${noun} must be supplied for all ${count} entries or none`);
  if (supplied.length) requireDistinctText(supplied.map((entry) => entry[key]), `entries.${key}`);
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const entries = requireList(value.entries, "entries", { min: CYNEFIN_KINDS.length, max: CYNEFIN_KINDS.length, noun: "Cynefin entries" }).map(validEntry);
  if (new Set(entries.map(({ kind }) => kind)).size !== CYNEFIN_KINDS.length) throw new TypeError("entries must hold each Cynefin kind exactly once");
  requireAllOrNoneOf(entries, "label", CYNEFIN_KINDS.length, "Translated labels");
  requireAllOrNoneOf(entries, "description", CYNEFIN_KINDS.length - 1, "Translated practices");
  const cliffLabel = optionalText(value.cliffLabel, "cliffLabel", { max: LIMITS.cliff });
  const unknownLabel = optionalText(value.unknownLabel, "unknownLabel", { max: LIMITS.unknown });
  return {
    ...presentationText(value),
    entries,
    ...(cliffLabel !== undefined && { cliffLabel }),
    ...(unknownLabel !== undefined && { unknownLabel }),
  };
}

export function render(parameters, { measureText, options, theme, label: localize = englishLabels }) {
  const layout = layoutCynefin(parameters, measureText, options, localize);
  return {
    body: React.createElement(DiagramBody, { layout, options, theme }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
