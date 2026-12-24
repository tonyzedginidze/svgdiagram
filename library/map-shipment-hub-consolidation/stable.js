import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { ShipmentHubConsolidationBody, layoutShipmentHubConsolidation, projectShipmentSite } from "./map-shipment-hub-consolidation.jsx";

export const id = "map-shipment-hub-consolidation";
export const systemInstruction = `Compare direct shipments with the same shipments sent through one shared hub, using two matched maps and a count-weighted distance ledger. It suits explicitly supplied consolidation proposals. Give one common freight unit and one distanceUnit, each up to 11 characters. Every site has a distinct label up to 20 characters and explicitly supplied latitude and longitude within the contiguous U.S. frame. Give two to four origins with positive whole shipment counts and supplied directDistance to the receiving destination and hubDistance to the transfer hub. Give the hub, deliverySite and the supplied positive onwardDistance from hub to delivery site. Use only supplied distances on the same basis. Map routes show endpoint connections. Do not derive travel distance or time from the map or assume costs, feasibility, or savings. ${presentationInstruction("that names the candidate consolidation")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 11},
    distanceUnit: {"type": "string", "minLength": 1, "maxLength": 11},
    origins: {
      "type": "array",
      "minItems": 2,
      "maxItems": 4,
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
          "count": {
            "type": "integer",
            "minimum": 1,
            "maximum": 10000
          },
          "directDistance": {
            "type": "number",
            "minimum": 0.01,
            "maximum": 10000
          },
          "hubDistance": {
            "type": "number",
            "minimum": 0.01,
            "maximum": 10000
          }
        },
        "required": [
          "label",
          "latitude",
          "longitude",
          "count",
          "directDistance",
          "hubDistance"
        ]
      }
    },
    hub: {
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
        }
      },
      "required": [
        "label",
        "latitude",
        "longitude"
      ]
    },
    deliverySite: {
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
        }
      },
      "required": [
        "label",
        "latitude",
        "longitude"
      ]
    },
    onwardDistance: {"type": "number", "minimum": 0.01, "maximum": 10000},
  },
  required: ["unit","distanceUnit","origins","hub","deliverySite","onwardDistance"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const unit = requiredText(input.unit, "unit", { max: fields.unit.maxLength });
  const distanceUnit = requiredText(input.distanceUnit, "distanceUnit", { max: fields.distanceUnit.maxLength });
  function amount(value, name, schema) {
    return requiredNumber(value, name, { min: schema.minimum, max: schema.maximum, integer: schema.type === "integer" });
  }
  function readPoint(item, name, props) {
    requireKnownFields(item, name, props);
    const point = {
      label: requiredText(item.label, name + ".label", { max: props.label.maxLength }),
      latitude: amount(item.latitude, name + ".latitude", props.latitude),
      longitude: amount(item.longitude, name + ".longitude", props.longitude),
    };
    if (!projectShipmentSite(point)) throw new TypeError(`${name} lies outside the supported contiguous U.S. map frame`);
    return point;
  }
  const hub = readPoint(input.hub, "hub", fields.hub.properties);
  const deliverySite = readPoint(input.deliverySite, "deliverySite", fields.deliverySite.properties);
  const onwardDistance = amount(input.onwardDistance, "onwardDistance", fields.onwardDistance);
  const props = fields.origins.items.properties;
  const origins = requireList(input.origins, "origins", { min: fields.origins.minItems, max: fields.origins.maxItems }).map((item, i) => {
    const name = "origins[" + i + "]";
    return {
      ...readPoint(item, name, props),
      count: amount(item.count, name + ".count", props.count),
      directDistance: amount(item.directDistance, name + ".directDistance", props.directDistance),
      hubDistance: amount(item.hubDistance, name + ".hubDistance", props.hubDistance),
    };
  });
  const points = [...origins, hub, deliverySite];
  requireDistinctText(points.map(({ label }) => label), "shipment site labels");
  if (new Set(points.map(({ latitude, longitude }) => JSON.stringify([latitude, longitude]))).size !== points.length) throw new TypeError("All sites need distinct map coordinates");
  return { ...presentationText(input), unit, distanceUnit, origins, hub, deliverySite, onwardDistance };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutShipmentHubConsolidation(parameters, measureText, options, localize);
  return { body: React.createElement(ShipmentHubConsolidationBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
