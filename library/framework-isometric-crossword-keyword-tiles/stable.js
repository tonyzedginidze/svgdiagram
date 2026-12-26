import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireDistinctText, requireKnownFields, requireList, requiredText,
} from "svgdiagram-ai/kit";
import { crosswordGrid } from "./crossword-grid.js";
import { CrosswordTilesBody, layoutCrosswordTiles } from "./framework-isometric-crossword-keyword-tiles.jsx";

export const id = "framework-isometric-crossword-keyword-tiles";

const LIMITS = Object.freeze({ satellites: { min: 3, max: 6 }, hub: { min: 4, max: 10 }, word: { min: 3, max: 8 }, description: 80 });
// One character must make one tile even after uppercasing. The supported scripts use single BMP
// code points here. In particular, spelling ß as SS preserves explicit intersections.
const WORD = /^[A-Za-zÀ-ÖØ-Þà-öø-ÿĀ-ıĴ-ňŊ-žƠơƯưẠ-ỹ々ぁ-ゖァ-ヺーㄅ-ㄩㄱ-ㅎ㐀-䶿一-鿿가-힣]+$/;

export const systemInstruction = `Show one theme word and ${LIMITS.satellites.min} to ${LIMITS.satellites.max} related words as a crossword of solid letter tiles: the theme word across, each related word down through a letter it shares with it, with numbered clues beside the grid. Use for company values, campaign keywords, strategy themes or a program's pillars gathered around one word.
Give hub.label as the theme word, ${LIMITS.hub.min} to ${LIMITS.hub.max} characters (Latin letters, Han characters, kana, Bopomofo or Hangul) with no spaces or digits, using SS for ß and IJ for Ĳ, and hub.description saying what the theme means for the request's subject. Give each satellite a label of ${LIMITS.word.min} to ${LIMITS.word.max} characters in those scripts sharing at least one character with the hub label, and a description of 1 to ${LIMITS.description} characters saying specifically what that word stands for here. Prefer satellites that share different letters of the hub, so every word finds its own crossing; two satellites crossing neighboring hub letters must run to opposite sides of it. The grid shows how the words cross only, never rank, weight or order.
${presentationInstruction("that names the theme and its subject")}`;

const wordProperties = {
  label: { type: "string", minLength: LIMITS.word.min, maxLength: LIMITS.word.max, pattern: WORD.source },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};
const hubProperties = { ...wordProperties, label: { ...wordProperties.label, minLength: LIMITS.hub.min, maxLength: LIMITS.hub.max } };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    hub: { type: "object", additionalProperties: false, properties: hubProperties, required: ["label", "description"] },
    satellites: { type: "array", minItems: LIMITS.satellites.min, maxItems: LIMITS.satellites.max, items: { type: "object", additionalProperties: false, properties: wordProperties, required: ["label", "description"] } },
  },
  required: ["hub", "satellites"],
};

export const options = Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function validWord(value, path, { min, max }) {
  requireKnownFields(value, path, wordProperties);
  const label = requiredText(value.label, `${path}.label`, { min, max });
  if (!WORD.test(label)) throw new TypeError(`${path}.label must use only Latin letters, Han characters, kana, Bopomofo or Hangul without spaces (use SS for ß and IJ for Ĳ)`);
  return { label, description: requiredText(value.description, `${path}.description`, { max: LIMITS.description }) };
}

export function validate(value, { language } = {}) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const hub = validWord(value.hub, "hub", LIMITS.hub);
  const satellites = requireList(value.satellites, "satellites", { ...LIMITS.satellites, noun: "satellites" }).map((satellite, index) => validWord(satellite, `satellites[${index}]`, LIMITS.word));
  const grid = crosswordGrid(hub.label, satellites.map((satellite) => satellite.label), language);
  requireDistinctText([grid.hub, ...grid.downs.map(down => down.word)], "hub and satellite labels");
  return { ...presentationText(value), hub, satellites };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutCrosswordTiles(parameters, { measureText }, options);
  return { body: React.createElement(CrosswordTilesBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
