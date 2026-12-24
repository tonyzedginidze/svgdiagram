import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  equalAmountSums,
  optionalUnit,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requirePercentageTotal,
  requiredNumber,
  requiredText,
  sumAmounts,
} from "svgdiagram-ai/kit";
import { ConservedPoolBody, layoutConservedPool } from "./chart-conserved-pool-merged-sources-split-uses.jsx";

export const id = "chart-conserved-pool-merged-sources-split-uses";
const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const partProperties = { label: text(22), value: { type: "number", minimum: 0 } };
const parts = { type: "array", minItems: 2, maxItems: 4,
  items: { type: "object", additionalProperties: false, properties: partProperties, required: ["label", "value"] } };
const subjectProperties = { title: text(26) };

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    inputsLabel: text(22),
    outputsLabel: text(22),
    subject: { type: "object", additionalProperties: false, properties: subjectProperties, required: ["title"] },
    inputs: parts,
    outputs: parts,
    prefix: text(3),
    suffix: text(12),
  },
  required: ["inputsLabel", "outputsLabel", "subject", "inputs", "outputs"],
};

export const systemInstruction = `Show two complete marginal decompositions of the same positive whole as two to four incoming amount-thickness arms merging into one named total and two to four outgoing arms splitting from that total. Suitable for a programme's funding sources and uses, common staffing hours and their work allocation, or energy supply and end uses. inputs and outputs each contain two to four supplied parts, preserving their independent source order. Every part has a distinct label within its own side, up to 22 characters, and a finite nonnegative value in one identical quantity, unit, magnitude and period across both sides. Each side is complete, mutually exclusive and sums to exactly the same positive whole; never fill a residual, infer an omitted part, round totals into agreement or invent a balancing amount. inputsLabel and outputsLabel, up to 22 characters, name the two sides, such as Sources and Uses. subject.title, up to 26 characters, names the shared total. The renderer calculates and displays that total once. The one common front-thickness scale represents every amount exactly; fixed horizontal lengths and material depth carry no quantity. Source classifications end at the merged total. Output classifications begin independently after it: no internal paths, matched colors or source-to-output allocations are reported or inferred. Zero parts retain an explicit zero caption without a solid arm. Positive distinctions below drawable coordinate resolution reject instead of receiving a fake minimum thickness. Optional prefix of 1–3 and suffix of 1–12 characters preserve only the supplied common unit and magnitude. A literal % suffix requires both sides to be shares of the same whole totaling 100 and no prefix. Never use incomplete margins, independent totals, transit losses, growth, storage changes, percentages with different bases, or a supplied pairwise flow matrix. ${presentationInstruction("that identifies the common measure and illustrative or reported status")}`;

export const options = {
  typography: DESIGN_STYLE_OPTIONS.typography,
  finish: DESIGN_STYLE_OPTIONS.finish,
  accent: { type: "color", label: "Conserved whole", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const inputsLabel = requiredText(value.inputsLabel, "inputsLabel", { max: 22 });
  const outputsLabel = requiredText(value.outputsLabel, "outputsLabel", { max: 22 });
  requireDistinctText([inputsLabel, outputsLabel], "side headings");
  requireKnownFields(value.subject, "subject", subjectProperties);
  const subject = { title: requiredText(value.subject.title, "subject.title", { max: 26 }) };
  const readParts = field => {
    const items = requireList(value[field], field, { min: 2, max: 4, noun: "complete marginal parts" })
      .map((part, index) => {
        const name = `${field}[${index}]`;
        requireKnownFields(part, name, partProperties);
        return { label: requiredText(part.label, `${name}.label`, { max: 22 }),
          value: requiredNumber(part.value, `${name}.value`, { min: 0 }) };
      });
    requireDistinctText(items.map(part => part.label), `${field} labels`);
    return items;
  };
  const inputs = readParts("inputs"), outputs = readParts("outputs");
  const incoming = inputs.map(part => part.value), outgoing = outputs.map(part => part.value);
  if (!equalAmountSums(incoming, outgoing)) {
    throw new TypeError("The complete input and output amounts must sum to exactly the same whole");
  }
  const total = sumAmounts(incoming);
  if (!(Number.isFinite(total) && total > 0)) throw new TypeError("The conserved whole must be positive and finite");
  const prefix = optionalUnit(value.prefix, "prefix", { max: 3 });
  const suffix = optionalUnit(value.suffix, "suffix", { max: 12 });
  if (suffix === "%") {
    if (prefix !== undefined) throw new TypeError("Percentage compositions must not carry a currency or amount prefix");
    requirePercentageTotal(incoming, "inputs");
  }
  return { ...presentationText(value), inputsLabel, outputsLabel, subject, inputs, outputs,
    ...(prefix !== undefined && { prefix }), ...(suffix !== undefined && { suffix }) };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutConservedPool(parameters, measureText, options, localize);
  return { body: React.createElement(ConservedPoolBody, { layout, options }),
    width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
