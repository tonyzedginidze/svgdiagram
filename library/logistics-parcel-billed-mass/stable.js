import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { ParcelBilledMassBody, layoutParcelBilledMass } from "./logistics-parcel-billed-mass.jsx";

export const id = "logistics-parcel-billed-mass";
const PARCEL_COUNT = { min: 1, max: 4, noun: "parcels" };

export const systemInstruction = `Show measured parcel dimensions as projected cartons alongside actual and dimensional mass on one shared scale. It suits shipping quotes for packages with an explicitly supplied dimensional billing rule. Give dimensionUnit and massUnit, each up to nine characters, and volumeDivisor from 0.1 to 1,000,000 cubic dimension units per mass unit. Supply ${PARCEL_COUNT.min}–${PARCEL_COUNT.max} parcels in order, each with a distinct name up to 23 characters, exterior length, width and height from 0.1 to 2,000 in the shared dimension unit, and actualMass from 0.001 to 100,000 in the shared mass unit. Dimensional mass is exterior volume divided by that divisor; the billing basis is the higher mass when the two differ. Readings are before any carrier rounding, minimums, surcharges or rate lookup. Preserve supplied values and never infer a carrier divisor, mass, dimension or fee. ${presentationInstruction("that names the parcel billing comparison")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    dimensionUnit: {"type": "string", "minLength": 1, "maxLength": 9},
    massUnit: {"type": "string", "minLength": 1, "maxLength": 9},
    volumeDivisor: {"type": "number", "minimum": 0.1, "maximum": 1000000},
    parcels: {
      "type": "array",
      "minItems": PARCEL_COUNT.min,
      "maxItems": PARCEL_COUNT.max,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "name": {
            "type": "string",
            "minLength": 1,
            "maxLength": 23
          },
          "length": {
            "type": "number",
            "minimum": 0.1,
            "maximum": 2000
          },
          "width": {
            "type": "number",
            "minimum": 0.1,
            "maximum": 2000
          },
          "height": {
            "type": "number",
            "minimum": 0.1,
            "maximum": 2000
          },
          "actualMass": {
            "type": "number",
            "minimum": 0.001,
            "maximum": 100000
          }
        },
        "required": [
          "name",
          "length",
          "width",
          "height",
          "actualMass"
        ]
      }
    },
  },
  required: ["dimensionUnit","massUnit","volumeDivisor","parcels"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const text=(value,key,schema)=>requiredText(value,key,{max:schema.maxLength});
  const number=(value,key,schema)=>requiredNumber(value,key,{min:schema.minimum,max:schema.maximum});
  const dimensionUnit=text(input.dimensionUnit,"dimensionUnit",fields.dimensionUnit);
  const massUnit=text(input.massUnit,"massUnit",fields.massUnit);
  const volumeDivisor=number(input.volumeDivisor,"volumeDivisor",fields.volumeDivisor);
  const schema=fields.parcels.items.properties;
  const parcels=requireList(input.parcels,"parcels",PARCEL_COUNT).map((parcel,i)=>{
    const field="parcels["+i+"]";
    requireKnownFields(parcel,field,schema);
    const dimensions=Object.fromEntries(["length","width","height","actualMass"].map((key)=>[key,number(parcel[key],field+"."+key,schema[key])]));
    return {name:text(parcel.name,field+".name",schema.name),...dimensions};
  });
  requireDistinctText(parcels.map(({name})=>name),"parcel names");
  return {...presentationText(input),dimensionUnit,massUnit,volumeDivisor,parcels};
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutParcelBilledMass(parameters, measureText, options, localize);
  return { body: React.createElement(ParcelBilledMassBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
