import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireAllOrNone, requireDistinctText,
  requireKnownFields, requireList, requireObject, requiredExactText, requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { BenefitHorizonBody, layoutBenefitHorizon } from "./matrix-benefit-horizon-grid-listed-entries.jsx";

export const id = "matrix-benefit-horizon-grid-listed-entries";

const LIMITS = Object.freeze({ axisLabel: 28, levelName: 20, levels: { min: 3, max: 4 }, entries: { min: 3, max: 24 }, entryName: 36, perCell: 6 });

export const systemInstruction = `Show a grid of ordered benefit levels (rows, highest at the top) against time horizons (columns, soonest at the left), with ${LIMITS.entries.min}–${LIMITS.entries.max} named entries listed in the cell of their supplied benefit level and horizon. It suits analyst priority matrices for emerging technologies, product bet portfolios, initiative roadmaps by payoff and policy or trend horizon scans.
Give yAxis, the benefit scale, and xAxis, the time horizons, each with a label of at most ${LIMITS.axisLabel} characters (such as Benefit or Years to mainstream adoption) and ${LIMITS.levels.min}–${LIMITS.levels.max} distinct levelNames of at most ${LIMITS.levelName} characters. List yAxis levelNames lowest benefit first (such as Low, Moderate, High, Transformational) and xAxis levelNames soonest first (such as Less than 2 years, 2 to 5 years, 5 to 10 years, More than 10 years).
Give at most ${LIMITS.entries.max} entries in the request's order (when it names more, keep the ones it stresses or merge related ones), each with a distinct name of at most ${LIMITS.entryName} characters, x, the exact xAxis level name, y, the exact yAxis level name, and an optional icon for every entry or for none: a common Tabler icon that fits the entry (such as tabler:robot, tabler:chart-line, tabler:users, tabler:shield-check, tabler:truck or tabler:building-bank), or for a named product or company its thesvg-color logo, taking the -light variant when the logo has one (such as thesvg-color:github-light). At most ${LIMITS.perCell} entries share one cell. Place entries only where the request assesses them; never infer a level or horizon from a name, invent an assessment or move an entry to fill an empty cell. When the request is a made-up example, say so briefly in the subtext. ${presentationInstruction("that names the assessment")}`;

const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const axisSchema = {
  type: "object", additionalProperties: false,
  properties: { label: text(LIMITS.axisLabel), levelNames: { type: "array", minItems: LIMITS.levels.min, maxItems: LIMITS.levels.max, items: text(LIMITS.levelName) } },
  required: ["label", "levelNames"],
};
const entryProperties = { name: text(LIMITS.entryName), x: text(LIMITS.levelName), y: text(LIMITS.levelName), icon: text(64) };

export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    yAxis: axisSchema,
    xAxis: axisSchema,
    entries: { type: "array", minItems: LIMITS.entries.min, maxItems: LIMITS.entries.max, items: { type: "object", additionalProperties: false, properties: entryProperties, required: ["name", "x", "y"] } },
  },
  required: ["yAxis", "xAxis", "entries"],
};

export const options = {
  ...Object.fromEntries(["cardShape", "borderWeight", "shadow", "finish", "typography", "spacing", "iconShape", "iconPaint"].map(name => [name, DESIGN_STYLE_OPTIONS[name]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validAxis(value, field) {
  requireKnownFields(value, field, axisSchema.properties);
  requireList(value.levelNames, `${field}.levelNames`, { ...LIMITS.levels, noun: "level names" });
  const levelNames = value.levelNames.map((name, i) => requiredExactText(name, `${field}.levelNames[${i}]`, { max: LIMITS.levelName }));
  requireDistinctText(levelNames, `${field}.levelNames`);
  return { label: requiredText(value.label, `${field}.label`, { max: LIMITS.axisLabel }), levelNames };
}

function level(value, field, axis) {
  const name = requiredExactText(value, field, { max: LIMITS.levelName });
  if (!axis.levelNames.includes(name)) throw new TypeError(`${field} must exactly name one of ${axis.levelNames.join(", ")}`);
  return name;
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const yAxis = validAxis(value.yAxis, "yAxis"), xAxis = validAxis(value.xAxis, "xAxis");
  requireList(value.entries, "entries", { ...LIMITS.entries, noun: "entries" });
  const entries = value.entries.map((entry, i) => {
    const field = `entries[${i}]`;
    requireObject(entry, field);
    requireKnownFields(entry, field, entryProperties);
    return {
      name: requiredText(entry.name, `${field}.name`, { max: LIMITS.entryName }),
      x: level(entry.x, `${field}.x`, xAxis),
      y: level(entry.y, `${field}.y`, yAxis),
      ...(entry.icon !== undefined && { icon: requiredIcon(entry.icon, `${field}.icon`) }),
    };
  });
  requireAllOrNone(entries, "icon", "Give an icon for every entry or for none");
  requireDistinctText(entries.map(entry => entry.name), "entries[].name");
  const occupancy = new Map();
  entries.forEach(entry => {
    const key = JSON.stringify([entry.x, entry.y]), count = (occupancy.get(key) ?? 0) + 1;
    if (count > LIMITS.perCell) throw new TypeError(`At most ${LIMITS.perCell} entries can share the ${entry.y} / ${entry.x} cell`);
    occupancy.set(key, count);
  });
  return { ...presentationText(value), yAxis, xAxis, entries };
}

export function render({ title, subtext, ...parameters }, { measureText, options }) {
  const layout = layoutBenefitHorizon(parameters, measureText, options);
  return { body: React.createElement(BenefitHorizonBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
