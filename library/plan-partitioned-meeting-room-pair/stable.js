import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, boxesOverlap,
  requireChoice, requireDistinctText, requireList, requiredNumber, requiredText, sumAmountProducts, sumAmounts,
} from "svgdiagram-ai/kit";
import { CHAIR, MeetingRoomPairBody, layoutMeetingRoomPair } from "./plan-partitioned-meeting-room-pair.jsx";

export const id = "plan-partitioned-meeting-room-pair";
export const systemInstruction = `Compare seating in two configurations of the same meeting, training, or event room. Give width from 6 to 14 meters, depth from 4 to 10 meters, and partitionX from 2 to width minus 2 meters. The partition spans the room depth in the before layout only. Supply distinct beforeLabel and afterLabel up to 24 characters and 2 to 6 tables overall, with at least one per layout. Each table names its layout (before or after), its top-left x and y in meters, width from 0.65 to 13 meters, depth from 0.65 to 4 meters, and an even seat count from 2 to 12. The drawing spaces seats evenly along the table's two long edges. Keep every table-and-seat envelope within the room and clear of other envelopes and the partition. Use the supplied table locations and counts. Do not infer a code capacity or clearance rating. ${presentationInstruction("that names the shared room")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    width: {"type": "number", "minimum": 6, "maximum": 14},
    depth: {"type": "number", "minimum": 4, "maximum": 10},
    partitionX: {"type": "number", "minimum": 2, "maximum": 12},
    beforeLabel: {"type": "string", "minLength": 1, "maxLength": 24},
    afterLabel: {"type": "string", "minLength": 1, "maxLength": 24},
    tables: {
      "type": "array",
      "minItems": 2,
      "maxItems": 6,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "layout": {
            "type": "string",
            "enum": [
              "before",
              "after"
            ]
          },
          "x": {
            "type": "number",
            "minimum": 0,
            "maximum": 14
          },
          "y": {
            "type": "number",
            "minimum": 0,
            "maximum": 10
          },
          "width": {
            "type": "number",
            "minimum": 0.65,
            "maximum": 13
          },
          "depth": {
            "type": "number",
            "minimum": 0.65,
            "maximum": 4
          },
          "seats": {
            "type": "integer",
            "minimum": 2,
            "maximum": 12
          }
        },
        "required": [
          "layout",
          "x",
          "y",
          "width",
          "depth",
          "seats"
        ]
      }
    },
  },
  required: ["width","depth","partitionX","beforeLabel","afterLabel","tables"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

function footprint({ x, y, width, depth }) {
  return {
    left: x, top: sumAmounts([y, -CHAIR.reach]), right: sumAmounts([x, width]), bottom: sumAmounts([y, depth, CHAIR.reach]),
  };
}

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const width = requiredNumber(input.width, "width", { min: fields.width.minimum, max: fields.width.maximum });
  const depth = requiredNumber(input.depth, "depth", { min: fields.depth.minimum, max: fields.depth.maximum });
  const partitionX = requiredNumber(input.partitionX, "partitionX", { min: fields.partitionX.minimum, max: Math.min(fields.partitionX.maximum, width - 2) });
  const beforeLabel = requiredText(input.beforeLabel, "beforeLabel", { max: fields.beforeLabel.maxLength });
  const afterLabel = requiredText(input.afterLabel, "afterLabel", { max: fields.afterLabel.maxLength });
  requireDistinctText([beforeLabel, afterLabel], "layout labels");
  const schema = fields.tables.items.properties;
  const tables = requireList(input.tables, "tables", { min: fields.tables.minItems, max: fields.tables.maxItems }).map((entry, i) => {
    const field = "tables[" + i + "]";
    requireKnownFields(entry, field, schema);
    const layout = requireChoice(entry.layout, field + ".layout", schema.layout.enum);
    const dimensions = Object.fromEntries(["x", "y", "width", "depth", "seats"].map((key) => {
      const constraints = schema[key];
      return [key, requiredNumber(entry[key], field + "." + key, { min: constraints.minimum, max: constraints.maximum, integer: key === "seats" })];
    }));
    if (dimensions.seats % 2 || dimensions.width < sumAmountProducts([[dimensions.seats / 2, CHAIR.pitch]])) {
      throw new TypeError(field + " needs an even seat count and enough width on both sides");
    }
    const use = footprint(dimensions);
    const edge = CHAIR.wall;
    if (use.left < edge || use.right > sumAmounts([width, -edge]) || use.top < edge || use.bottom > sumAmounts([depth, -edge])) {
      throw new TypeError(field + " places furniture outside the usable footprint");
    }
    if (layout === "before" && use.left < sumAmounts([partitionX, edge / 2]) && use.right > sumAmounts([partitionX, -edge / 2])) {
      throw new TypeError(field + " places furniture through the partition");
    }
    return { layout, ...dimensions };
  });
  for (const layout of schema.layout.enum) {
    const uses = tables.filter((table) => table.layout === layout).map(footprint);
    if (!uses.length || uses.some((use, i) => uses.slice(i + 1).some((next) => boxesOverlap(use, next)))) {
      throw new TypeError("Each layout needs one or more non-overlapping furniture envelopes");
    }
  }
  return { ...presentationText(input), width, depth, partitionX, beforeLabel, afterLabel, tables };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutMeetingRoomPair(parameters, measureText, options, localize);
  return { body: React.createElement(MeetingRoomPairBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
