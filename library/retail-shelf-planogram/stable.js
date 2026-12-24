import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, decimalIntegerGrid, presentationInstruction, presentationText,
  requireChoice, requireDistinctText, requireKnownFields, requireList, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { measure, Body } from "./retail-shelf-planogram.jsx";

export const id = "retail-shelf-planogram";
const packs=["bottle","carton","can"];
const shelvesFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 21},
};
const productsFields = {
  label: {"type": "string", "minLength": 1, "maxLength": 22},
  shelf: {"type": "string", "minLength": 1, "maxLength": 21},
  facings: {"type": "integer", "minimum": 1, "maximum": 25},
  width: {"type": "number", "minimum": 0.1, "maximum": 100},
  kind: {type: "string", enum: packs},
};
export const systemInstruction = `Place a row of pack silhouettes at their real facing widths on each shelf. Shelf tags identify each product run and the register reconciles its linear space. Use a front shelf elevation with equal shelf widths. Supply shelf labels and product runs in left-to-right order per shelf. Use bottle, carton, or can; widths and shelf capacity use centimeters. Pack heights are schematic. Preserve supplied values and labels. ${presentationInstruction("that names the subject")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    width: {"type": "number", "minimum": 10, "maximum": 400},
    shelves: { type: "array", minItems: 1, maxItems: 4, items: { type: "object", additionalProperties: false, properties: shelvesFields, required: Object.keys(shelvesFields) } },
    products: { type: "array", minItems: 2, maxItems: 12, items: { type: "object", additionalProperties: false, properties: productsFields, required: Object.keys(productsFields) } },
  },
  required: ["width", "shelves", "products"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };
export function validate(input) {
  requireKnownFields(input, "parameters", responseSchema.properties);
  const width = requiredNumber(input.width, "width", { min: 10, max: 400 });
  const shelves = requireList(input.shelves, "shelves", { min: 1, max: 4, noun: "shelves" }).map((item, i) => {
    const field = `shelves[${i}]`;
    requireKnownFields(item, field, shelvesFields);
    return {
      label: requiredExactText(item.label, field + ".label", { max: 21 }),
    };
  });
  requireDistinctText(shelves.map(item => item.label), "shelves labels");
  const products = requireList(input.products, "products", { min: 2, max: 12, noun: "products" }).map((item, i) => {
    const field = `products[${i}]`;
    requireKnownFields(item, field, productsFields);
    return {
      label: requiredText(item.label, field + ".label", { max: 22 }),
      shelf: requiredExactText(item.shelf, field + ".shelf", { max: 21 }),
      facings: requiredNumber(item.facings, field + ".facings", { min: 1, max: 25, integer: true }),
      width: requiredNumber(item.width, field + ".width", { min: 0.1, max: 100 }),
      kind: requireChoice(item.kind, field + ".kind", packs),
    };
  });
  requireDistinctText(products.map(item => item.label), "products labels");

  for(const p of products) if(!shelves.some(s=>s.label===p.shelf)) throw new TypeError("Each product needs an exact shelf reference");
  for(const shelf of shelves){
    const placed=products.filter(p=>p.shelf===shelf.label);
    const [capacity,...widths]=decimalIntegerGrid([width,...placed.map(p=>p.width)]).values;
    const used=widths.reduce((sum,part,i)=>sum+part*BigInt(placed[i].facings),0n);
    if(!placed.length||used>capacity) throw new TypeError("Each shelf must have products fitting its clear width");
  }

  return { ...presentationText(input), width, shelves, products };
}
export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = measure(parameters, measureText, options, localize);
  return { body: React.createElement(Body, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
