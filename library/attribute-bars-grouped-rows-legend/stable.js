import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireChoice, requireList, requireObject,
  requiredText,
} from "svgdiagram-ai/kit";
import { AttributeBarsBody, layoutAttributeBars } from "./attribute-bars-grouped-rows-legend.jsx";

export const id = "attribute-bars-grouped-rows-legend";

const SCALES = ["levels", "scores"];
const LEVELS = ["low", "medium", "high"];
const LEVEL_NAMES = ["Low", "Medium", "High"];
const LIMITS = Object.freeze({ option: 24, attribute: 32, value: 6, levelName: 12, maxScore: 1000, minAttributes: 3, maxAttributes: 6 });
const SCORE = /^\d+(?:\.\d+)?$/;

export const systemInstruction = `Compare two or three options across three to six attributes as bars: one row per attribute, one bar per option. Typical attributes are cost, speed, effort, risk, learning curve, or scalability.
Name each option in at most 24 characters and each attribute in at most 32 characters, in the same option order everywhere. Choose one scale for the whole chart. Use scale scores only when the request gives a numeric score for every option on every attribute: set scoreMax to the top of the scale the request uses (such as 5, 10, or 100) and give every value as that number, such as 7 or 8.5. Otherwise use scale levels and give every value as low, medium, or high, judged relative to the other options from what the request says and your own knowledge; never invent numeric scores, amounts, percentages, or dates. Values contain at most six characters. Low, medium, and high indicate ordered levels, not measured ratios or automatic good/bad judgments. For every attribute give exactly one value per option. When the request is not in English, set levelNames to the three level words in its language, from lowest to highest, each at most 12 characters. ${presentationInstruction("that names the comparison")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    options: { type: "array", minItems: 2, maxItems: 3, items: { type: "string", maxLength: LIMITS.option } },
    scale: { type: "string", enum: SCALES },
    scoreMax: { type: "number", minimum: 1, maximum: LIMITS.maxScore },
    levelNames: { type: "array", minItems: 3, maxItems: 3, items: { type: "string", maxLength: LIMITS.levelName } },
    attributes: {
      type: "array",
      minItems: LIMITS.minAttributes,
      maxItems: LIMITS.maxAttributes,
      items: {
        type: "object",
        properties: {
          name: { type: "string", maxLength: LIMITS.attribute },
          values: { type: "array", minItems: 2, maxItems: 3, items: { type: "string", maxLength: LIMITS.value } },
        },
        required: ["name", "values"],
      },
    },
  },
  required: ["options", "scale", "attributes"],
};

// This chart has no icon controls or per-row color distribution; colors identify the compared options.
export const options = {
  ...Object.fromEntries(["cardShape", "borderWeight", "shadow", "typography", "spacing", "alignment", "finish"].map((name) => [name, DESIGN_STYLE_OPTIONS[name]])),
  accents: { type: "colors", count: 3, label: "Option colors", optional: true },
};

function validScoreMax(value, scale) {
  if (scale === "levels") {
    if (value !== undefined) throw new TypeError("scoreMax is only for scale scores");
    return undefined;
  }
  if (typeof value !== "number" || !Number.isFinite(value) || value < 1 || value > LIMITS.maxScore) {
    throw new TypeError(`scoreMax must be the top of the request's scale, a number from 1 to ${LIMITS.maxScore}`);
  }
  return value;
}

function validValue(value, field, scale, scoreMax) {
  const text = requiredText(value, field, { max: LIMITS.value });
  if (scale === "levels") {
    requireChoice(text, field, LEVELS);
  } else if (!SCORE.test(text) || Number(text) > scoreMax) {
    throw new TypeError(`${field} must be a score from 0 to ${scoreMax}, such as 7 or 8.5`);
  }
  return text;
}

function validAttribute(attribute, index, scale, scoreMax, optionCount) {
  const field = `attributes[${index}]`;
  requireObject(attribute, field);
  requireList(attribute.values, `${field}.values`, { min: optionCount, max: optionCount, noun: "values, one per option" });
  return {
    name: requiredText(attribute.name, `${field}.name`, { max: LIMITS.attribute }),
    values: attribute.values.map((value, valueIndex) => validValue(value, `${field}.values[${valueIndex}]`, scale, scoreMax)),
  };
}

function validLevelNames(levelNames, scale) {
  if (levelNames === undefined) return undefined;
  if (scale !== "levels") throw new TypeError("levelNames is only for scale levels");
  requireList(levelNames, "levelNames", { min: 3, max: 3, noun: "level names, lowest first" });
  return levelNames.map((name, index) => requiredText(name, `levelNames[${index}]`, { max: LIMITS.levelName }));
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.options, "options", { min: 2, max: 3, noun: "options" });
  const optionNames = value.options.map((name, index) => requiredText(name, `options[${index}]`, { max: LIMITS.option }));
  if (new Set(optionNames).size !== optionNames.length) throw new TypeError("options must have distinct names");
  requireChoice(value.scale, "scale", SCALES);
  const scoreMax = validScoreMax(value.scoreMax, value.scale);
  const levelNames = validLevelNames(value.levelNames, value.scale);
  requireList(value.attributes, "attributes", { min: LIMITS.minAttributes, max: LIMITS.maxAttributes, noun: "attributes" });
  const attributes = value.attributes.map((attribute, index) => validAttribute(attribute, index, value.scale, scoreMax, optionNames.length));
  if (new Set(attributes.map(({ name }) => name)).size !== attributes.length) throw new TypeError("attributes must have distinct names");
  return {
    ...presentationText(value),
    options: optionNames,
    scale: value.scale,
    ...(scoreMax !== undefined && { scoreMax }),
    ...(levelNames !== undefined && { levelNames }),
    attributes,
  };
}

// Each value becomes the bar and the text at its end: a score fills its share of the scale's top; a level fills that
// many of the scale's equal steps, so it reads as a rank rather than a measured ratio.
function barFor(value, { scale, scoreMax, levelNames }, localize) {
  if (scale === "scores") return { share: Number(value) / scoreMax, label: `${value}/${scoreMax}` };
  const level = LEVELS.indexOf(value);
  return { steps: { filled: level + 1, count: LEVELS.length }, label: levelNames?.[level] ?? localize(LEVEL_NAMES[level]) };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const { title, subtext, options: names, attributes } = parameters;
  const rows = attributes.map((attribute) => ({ name: attribute.name, bars: attribute.values.map((value) => barFor(value, parameters, localize)) }));
  const layout = layoutAttributeBars({ names, rows }, measureText, options);
  return {
    body: React.createElement(AttributeBarsBody, { rows, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
