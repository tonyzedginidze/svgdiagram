import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalText,
  presentationInstruction,
  presentationText,
  requireDistinctIdentifiers,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredExactText,
  requiredText,
} from "svgdiagram-ai/kit";
import { PairwiseCorrelationRoofBody, layoutPairwiseCorrelationRoof } from "./matrix-pairwise-correlation-roof.jsx";

export const id = "matrix-pairwise-correlation-roof";

const LIMITS = Object.freeze({
  characteristics: [3, 6],
  codes: [2, 4],
  name: 30,
  rowDescription: 56,
  code: 1,
  codeLabel: 24,
  codeDescription: 88,
});

export const systemInstruction = `Show pairwise qualitative relationships across ${LIMITS.characteristics[0]}–${LIMITS.characteristics[1]} factors as horizontal chevron lanes feeding into a 45-degree triangular diamond correlation roof on the right, accompanied by a coded relationship key. It suits architecture trade-offs, House of Quality correlations, portfolio synergies, and requirement interactions. characteristics holds ${LIMITS.characteristics[0]}–${LIMITS.characteristics[1]} distinct factors from top to bottom, each with name (up to ${LIMITS.name} characters) and optional description (up to ${LIMITS.rowDescription} characters). codes holds ${LIMITS.codes[0]}–${LIMITS.codes[1]} relationship types shown in the right-side key, each with code (a single uppercase letter or digit such as S, P, T, C), label (up to ${LIMITS.codeLabel} characters), and description (up to ${LIMITS.codeDescription} characters). correlations holds the supplied unordered pairs between distinct characteristics, each with from and to matching exact characteristics[].name values and code matching an exact codes[].code value. Omit pairs with no supplied relationship; never invent correlations or numbers not in the request. ${presentationInstruction("that names the correlation matrix")}`;

const textSchema = (maxLength) => ({ type: "string", minLength: 1, maxLength });

const characteristicSchema = {
  type: "object",
  properties: {
    name: textSchema(LIMITS.name),
    description: textSchema(LIMITS.rowDescription),
  },
  required: ["name"],
  additionalProperties: false,
};

const codeSchema = {
  type: "object",
  properties: {
    code: { type: "string", minLength: 1, maxLength: LIMITS.code, pattern: "^[A-Z0-9]$" },
    label: textSchema(LIMITS.codeLabel),
    description: textSchema(LIMITS.codeDescription),
  },
  required: ["code", "label", "description"],
  additionalProperties: false,
};

const correlationSchema = {
  type: "object",
  properties: {
    from: textSchema(LIMITS.name),
    to: textSchema(LIMITS.name),
    code: { type: "string", minLength: 1, maxLength: LIMITS.code },
  },
  required: ["from", "to", "code"],
  additionalProperties: false,
};

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    characteristics: {
      type: "array",
      items: characteristicSchema,
      minItems: LIMITS.characteristics[0],
      maxItems: LIMITS.characteristics[1],
    },
    codes: {
      type: "array",
      items: codeSchema,
      minItems: LIMITS.codes[0],
      maxItems: LIMITS.codes[1],
    },
    correlations: {
      type: "array",
      items: correlationSchema,
      minItems: 0,
      maxItems: (LIMITS.characteristics[1] * (LIMITS.characteristics[1] - 1)) / 2,
    },
  },
  required: ["characteristics", "codes", "correlations"],
  additionalProperties: false,
};

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  spacing: DESIGN_STYLE_OPTIONS.spacing,
  palette: DESIGN_STYLE_OPTIONS.palette,
};

export function validate(v) {
  requireObject(v, "parameters");
  requireKnownFields(v, "parameters", responseSchema.properties);

  requireList(v.characteristics, "characteristics", {
    min: LIMITS.characteristics[0],
    max: LIMITS.characteristics[1],
    noun: "characteristics",
  });
  const characteristics = v.characteristics.map((item, index) => {
    const field = `characteristics[${index}]`;
    requireObject(item, field);
    requireKnownFields(item, field, characteristicSchema.properties);
    const out = {
      name: requiredExactText(item.name, `${field}.name`, { max: LIMITS.name }),
    };
    const description = optionalText(item.description, `${field}.description`, { max: LIMITS.rowDescription });
    if (description !== undefined) out.description = description;
    return out;
  });
  requireDistinctText(characteristics.map((c) => c.name), "characteristics.name");
  const nameToIndex = new Map(characteristics.map((c, idx) => [c.name, idx]));

  requireList(v.codes, "codes", {
    min: LIMITS.codes[0],
    max: LIMITS.codes[1],
    noun: "relationship codes",
  });
  const codes = v.codes.map((entry, index) => {
    const field = `codes[${index}]`;
    requireObject(entry, field);
    requireKnownFields(entry, field, codeSchema.properties);
    const code = requiredExactText(entry.code, `${field}.code`, { max: LIMITS.code });
    if (!/^[A-Z0-9]$/.test(code)) {
      throw new TypeError(`${field}.code must be a single uppercase letter or digit`);
    }
    return {
      code,
      label: requiredText(entry.label, `${field}.label`, { max: LIMITS.codeLabel }),
      description: requiredText(entry.description, `${field}.description`, { max: LIMITS.codeDescription }),
    };
  });
  requireDistinctIdentifiers(codes.map((c) => c.code), "codes.code");
  requireDistinctText(codes.map((c) => c.label), "codes.label");
  const validCodes = new Set(codes.map((c) => c.code));

  const maxPairs = (characteristics.length * (characteristics.length - 1)) / 2;
  requireList(v.correlations, "correlations", { min: 0, max: maxPairs, noun: "correlations" });
  const seenPairs = new Set();
  const correlations = v.correlations.map((corr, index) => {
    const field = `correlations[${index}]`;
    requireObject(corr, field);
    requireKnownFields(corr, field, correlationSchema.properties);
    const from = requiredExactText(corr.from, `${field}.from`, { max: LIMITS.name });
    const to = requiredExactText(corr.to, `${field}.to`, { max: LIMITS.name });
    const code = requiredExactText(corr.code, `${field}.code`, { max: LIMITS.code });
    if (!nameToIndex.has(from)) throw new TypeError(`${field}.from must match a supplied characteristic name`);
    if (!nameToIndex.has(to)) throw new TypeError(`${field}.to must match a supplied characteristic name`);
    if (from === to) throw new TypeError(`${field} cannot correlate a characteristic with itself`);
    if (!validCodes.has(code)) throw new TypeError(`${field}.code must match a supplied code`);
    const i = nameToIndex.get(from);
    const j = nameToIndex.get(to);
    const pairKey = JSON.stringify(i < j ? [i, j] : [j, i]);
    if (seenPairs.has(pairKey)) throw new TypeError(`${field} duplicates an already supplied characteristic pair`);
    seenPairs.add(pairKey);
    return { from, to, code };
  });

  return {
    ...presentationText(v),
    characteristics,
    codes,
    correlations,
  };
}

export function render({ title, subtext, ...parameters }, { measureText, options: renderOptions, label: localize = englishLabels }) {
  const layout = layoutPairwiseCorrelationRoof(parameters, measureText, renderOptions, localize);
  return {
    body: React.createElement(PairwiseCorrelationRoofBody, { layout, options: renderOptions }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
