import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, boxesOverlap, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { QuarterSwingClearanceBody, layoutQuarterSwingClearance } from "./plan-quarter-swing-clearance.jsx";

export const id = "plan-quarter-swing-clearance";
export const systemInstruction = `Compare the fixed quarter-turn sweep of a door, gate, or swing panel against obstacles in two layouts. Give the common linear unit up to 10 characters, roomWidth and roomDepth as whole numbers from 25 to 2,500, and swingLength as a whole number from 1 to 2,000 that fits both room dimensions. Give distinct beforeLabel and afterLabel up to 20 characters. Give one to three rectangular obstacles with distinct IDs up to 17 characters, distinct labels up to 20 characters, and whole width and depth from 1 to 2,000. Give exactly one placement for each obstacle in each layout, for two to six placements total. Each placement gives the exact obstacleId, the exact supplied layout label, and whole x and y from 0 to 2,499 at the lower-left footprint corner. Obstacles fit the floor without overlapping interiors. The fixed hinge is at zero and the thin panel swings 90 degrees from positive x to positive y. Use only supplied dimensions and positions. Do not infer installation tolerance, certification, or code compliance. ${presentationInstruction("that names the two clearance layouts")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 10},
    roomWidth: {"type": "integer", "minimum": 25, "maximum": 2500},
    roomDepth: {"type": "integer", "minimum": 25, "maximum": 2500},
    swingLength: {"type": "integer", "minimum": 1, "maximum": 2000},
    beforeLabel: {"type": "string", "minLength": 1, "maxLength": 20},
    afterLabel: {"type": "string", "minLength": 1, "maxLength": 20},
    obstacles: {
      "type": "array",
      "minItems": 1,
      "maxItems": 3,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "id": {
            "type": "string",
            "minLength": 1,
            "maxLength": 17
          },
          "label": {
            "type": "string",
            "minLength": 1,
            "maxLength": 20
          },
          "width": {
            "type": "integer",
            "minimum": 1,
            "maximum": 2000
          },
          "depth": {
            "type": "integer",
            "minimum": 1,
            "maximum": 2000
          }
        },
        "required": [
          "id",
          "label",
          "width",
          "depth"
        ]
      }
    },
    placements: {
      "type": "array",
      "minItems": 2,
      "maxItems": 6,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "obstacleId": {
            "type": "string",
            "minLength": 1,
            "maxLength": 17
          },
          "layout": {
            "type": "string",
            "minLength": 1,
            "maxLength": 20
          },
          "x": {
            "type": "integer",
            "minimum": 0,
            "maximum": 2499
          },
          "y": {
            "type": "integer",
            "minimum": 0,
            "maximum": 2499
          }
        },
        "required": [
          "obstacleId",
          "layout",
          "x",
          "y"
        ]
      }
    },
  },
  required: ["unit","roomWidth","roomDepth","swingLength","beforeLabel","afterLabel","obstacles","placements"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const unit = requiredText(input.unit, "unit", { max: fields.unit.maxLength });
  const beforeLabel = requiredExactText(input.beforeLabel, "beforeLabel", { max: fields.beforeLabel.maxLength });
  const afterLabel = requiredExactText(input.afterLabel, "afterLabel", { max: fields.afterLabel.maxLength });
  requireDistinctText([beforeLabel, afterLabel], "layout names");
  function whole(value, key, schema) {
    return requiredNumber(value, key, { min: schema.minimum, max: schema.maximum, integer: true });
  }
  const roomWidth = whole(input.roomWidth, "roomWidth", fields.roomWidth);
  const roomDepth = whole(input.roomDepth, "roomDepth", fields.roomDepth);
  const swingLength = whole(input.swingLength, "swingLength", fields.swingLength);
  if (swingLength > Math.min(roomWidth, roomDepth)) throw new TypeError("The entire quarter-turn reference must fit the supplied floor");
  const obstacleFields = fields.obstacles.items.properties;
  const obstacles = requireList(input.obstacles, "obstacles", { min: fields.obstacles.minItems, max: fields.obstacles.maxItems }).map((item, i) => {
    const field = "obstacles[" + i + "]";
    requireKnownFields(item, field, obstacleFields);
    return {
      id: requiredExactText(item.id, field + ".id", { max: obstacleFields.id.maxLength }),
      label: requiredText(item.label, field + ".label", { max: obstacleFields.label.maxLength }),
      width: whole(item.width, field + ".width", obstacleFields.width),
      depth: whole(item.depth, field + ".depth", obstacleFields.depth),
    };
  });
  const byId = new Map(obstacles.map((item) => [item.id, item]));
  if (byId.size !== obstacles.length) throw new TypeError("Obstacle IDs must be distinct");
  requireDistinctText(obstacles.map(({ label }) => label), "obstacle labels");
  const schema = fields.placements.items.properties;
  const placements = requireList(input.placements, "placements", { min: fields.placements.minItems, max: fields.placements.maxItems }).map((item, i) => {
    const field = "placements[" + i + "]";
    requireKnownFields(item, field, schema);
    const layout = requiredExactText(item.layout, field + ".layout", { max: schema.layout.maxLength });
    const obstacleId = requiredExactText(item.obstacleId, field + ".obstacleId", { max: schema.obstacleId.maxLength });
    if (layout !== beforeLabel && layout !== afterLabel) throw new TypeError(field + " must name an exact layout");
    const obstacle = byId.get(obstacleId);
    if (!obstacle) throw new TypeError(field + " must name an exact obstacle");
    const x = whole(item.x, field + ".x", schema.x), y = whole(item.y, field + ".y", schema.y);
    if (x + obstacle.width > roomWidth || y + obstacle.depth > roomDepth) throw new TypeError(field + " must fit the floor");
    return { obstacleId, layout, x, y };
  });
  for (const name of [beforeLabel, afterLabel]) {
    const rows = placements.filter(({ layout }) => layout === name);
    if (rows.length !== obstacles.length || new Set(rows.map(({ obstacleId }) => obstacleId)).size !== rows.length) throw new TypeError(name + " needs one placement per obstacle");
    const rectangles = rows.map(({ x, y, obstacleId }) => {
      const { width, depth } = byId.get(obstacleId);
      return { left: x, top: y, right: x + width, bottom: y + depth };
    });
    if (rectangles.some((rect, i) => rectangles.slice(i + 1).some((other) => boxesOverlap(rect, other)))) {
      throw new TypeError(name + " has intersecting obstacle interiors");
    }
  }
  return { ...presentationText(input), unit, roomWidth, roomDepth, swingLength, beforeLabel, afterLabel, obstacles, placements };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutQuarterSwingClearance(parameters, measureText, options, localize);
  return { body: React.createElement(QuarterSwingClearanceBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
