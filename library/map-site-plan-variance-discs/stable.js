import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { SitePlanVarianceDiscsBody, layoutSitePlanVarianceDiscs, projectVarianceSite } from "./map-site-plan-variance-discs.jsx";

export const id = "map-site-plan-variance-discs";
export const systemInstruction = `Show plans and actuals as concentric discs on a common area scale, paired with a signed variance ledger. It suits regional volume, demand and capacity comparisons. Give 1–6 distinct site labels up to 20 characters, exact coordinates in the contiguous U.S. frame, and nonnegative whole plannedCount and actualCount for each site. Give a common unit up to 13 characters. Both counts use the same scope and basis at every site; zeros are explicit. When every count is zero, show the site points and zero ledger values. Use no inferred locations, comparisons, quantities, rates or causes. ${presentationInstruction("that names the multi-site measurement")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 13},
    sites: {
      "type": "array",
      "minItems": 1,
      "maxItems": 6,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "label": {
            "type": "string",
            "minLength": 1,
            "maxLength": 20
          },
          "latitude": {
            "type": "number",
            "minimum": 24,
            "maximum": 50
          },
          "longitude": {
            "type": "number",
            "minimum": -125,
            "maximum": -66
          },
          "plannedCount": {
            "type": "integer",
            "minimum": 0,
            "maximum": 1000000
          },
          "actualCount": {
            "type": "integer",
            "minimum": 0,
            "maximum": 1000000
          }
        },
        "required": [
          "label",
          "latitude",
          "longitude",
          "plannedCount",
          "actualCount"
        ]
      }
    },
  },
  required: ["unit","sites"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const unit = requiredText(input.unit, "unit", { max: fields.unit.maxLength });
  const schema = fields.sites.items.properties;
  const sites = requireList(input.sites, "sites", { min: fields.sites.minItems, max: fields.sites.maxItems }).map((item, i) => {
    const field = "sites[" + i + "]";
    requireKnownFields(item, field, schema);
    const label = requiredText(item.label, field + ".label", { max: schema.label.maxLength });
    const values = Object.fromEntries(Object.entries(schema).filter(([name]) => name !== "label").map(([key, bounds]) => [key,
      requiredNumber(item[key], field + "." + key, { min: bounds.minimum, max: bounds.maximum, integer: bounds.type === "integer" }),
    ]));
    const site = { label, ...values };
    if (!projectVarianceSite(site)) throw new TypeError(`${field} lies outside the supported contiguous U.S. map frame`);
    return site;
  });
  requireDistinctText(sites.map(({ label }) => label), "site labels");
  if (new Set(sites.map(({ latitude, longitude }) => JSON.stringify([latitude, longitude]))).size !== sites.length) throw new TypeError("Sites must have distinct coordinates");
  return { ...presentationText(input), unit, sites };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSitePlanVarianceDiscs(parameters, measureText, options, localize);
  return { body: React.createElement(SitePlanVarianceDiscsBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
