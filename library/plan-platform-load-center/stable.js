import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, anyBoxesOverlap, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { PlatformLoadCenterBody, layoutPlatformLoadCenter } from "./plan-platform-load-center.jsx";

export const id = "plan-platform-load-center";
export const systemInstruction = `Show the placement and horizontal weighted center of a single-layer loading platform, shelf, or staging deck. Give platformLength and platformDepth as whole numbers from 30 to 2,800 in one common positionUnit of at most 10 characters. Give one weight unit up to 10 characters. Supply three to five rectangular appliedLoads with distinct labels up to 22 characters. Each load has the whole-number x and y of its minimum footprint corner from 0 to 2,799, whole width and depth from 1 to 2,800, whole height from 1 to 2,000, and loadAmount from 0.01 to 100,000. Footprints fit without overlapping interiors. Each supplied weight acts at its own footprint center. Use only the supplied positions, dimensions, and weights. The diagram derives the horizontal load center without inferring mounting strength, ratings, safe limits, or a vertical center of gravity. ${presentationInstruction("that names the loaded platform")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    platformLength: {"type": "integer", "minimum": 30, "maximum": 2800},
    platformDepth: {"type": "integer", "minimum": 30, "maximum": 2800},
    positionUnit: {"type": "string", "minLength": 1, "maxLength": 10},
    unit: {"type": "string", "minLength": 1, "maxLength": 10},
    appliedLoads: {
      "type": "array",
      "minItems": 3,
      "maxItems": 5,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "label": {
            "type": "string",
            "minLength": 1,
            "maxLength": 22
          },
          "x": {
            "type": "integer",
            "minimum": 0,
            "maximum": 2799
          },
          "y": {
            "type": "integer",
            "minimum": 0,
            "maximum": 2799
          },
          "width": {
            "type": "integer",
            "minimum": 1,
            "maximum": 2800
          },
          "depth": {
            "type": "integer",
            "minimum": 1,
            "maximum": 2800
          },
          "height": {
            "type": "integer",
            "minimum": 1,
            "maximum": 2000
          },
          "loadAmount": {
            "type": "number",
            "minimum": 0.01,
            "maximum": 100000
          }
        },
        "required": [
          "label",
          "x",
          "y",
          "width",
          "depth",
          "height",
          "loadAmount"
        ]
      }
    },
  },
  required: ["platformLength","platformDepth","positionUnit","unit","appliedLoads"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const unit = requiredText(input.unit, "unit", { max: fields.unit.maxLength });
  const positionUnit = requiredText(input.positionUnit, "positionUnit", { max: fields.positionUnit.maxLength });
  const whole = (value, field, schema) => requiredNumber(value, field, { min: schema.minimum, max: schema.maximum, integer: true });
  const platformLength = whole(input.platformLength, "platformLength", fields.platformLength);
  const platformDepth = whole(input.platformDepth, "platformDepth", fields.platformDepth);
  const schema = fields.appliedLoads.items.properties;
  const appliedLoads = requireList(input.appliedLoads, "appliedLoads", { min: fields.appliedLoads.minItems, max: fields.appliedLoads.maxItems }).map((item, i) => {
    const field = "appliedLoads[" + i + "]";
    requireKnownFields(item, field, schema);
    const label = requiredText(item.label, field + ".label", { max: schema.label.maxLength });
    const dimensions = Object.fromEntries(["x", "y", "width", "depth", "height"].map((name) =>
      [name, whole(item[name], field + "." + name, schema[name])]));
    if (dimensions.x + dimensions.width > platformLength || dimensions.y + dimensions.depth > platformDepth) throw new TypeError(field + " must fit its platform");
    const loadAmount = requiredNumber(item.loadAmount, field + ".loadAmount", { min: schema.loadAmount.minimum, max: schema.loadAmount.maximum });
    return { label, ...dimensions, loadAmount };
  });
  requireDistinctText(appliedLoads.map(({ label }) => label), "load labels");
  const footprints = appliedLoads.map(({ x, y, width, depth }) => ({ left: x, top: y, right: x + width, bottom: y + depth }));
  if (anyBoxesOverlap(footprints)) throw new TypeError("Load footprint interiors cannot overlap");
  return { ...presentationText(input), platformLength, platformDepth, positionUnit, unit, appliedLoads };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPlatformLoadCenter(parameters, measureText, options, localize);
  return { body: React.createElement(PlatformLoadCenterBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
