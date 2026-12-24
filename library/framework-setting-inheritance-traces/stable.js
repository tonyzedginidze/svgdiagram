import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredExactText, requiredText, validHierarchy,
} from "svgdiagram-ai/kit";
import { SettingInheritanceTracesBody, layoutSettingInheritanceTraces } from "./framework-setting-inheritance-traces.jsx";

export const id = "framework-setting-inheritance-traces";
export const systemInstruction = `Give exactly three settings, each an id, label and supplied root value. Give 4 to 7 nodes for the scope tree, with one root omitting parent and exact references for all other parents. Use at most three levels and three children per nonleaf. For each explicit overrides record give one exact scopeId, settingId and replacement value. A scope can override each setting at most once; the root uses the supplied defaults. Descendants inherit the nearest defined value unless explicitly overridden. Preserve overrides even when their values equal the inherited values. Never infer settings or precedence. ${presentationInstruction("that names the configurable hierarchy")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    nodes: {
      "type": "array",
      "minItems": 4,
      "maxItems": 7,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "id": {
            "type": "string",
            "minLength": 1,
            "maxLength": 18
          },
          "label": {
            "type": "string",
            "minLength": 1,
            "maxLength": 21
          },
          "parent": {
            "type": "string",
            "minLength": 1,
            "maxLength": 18
          }
        },
        "required": [
          "id",
          "label"
        ]
      }
    },
    settings: {
      "type": "array",
      "minItems": 3,
      "maxItems": 3,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "id": {
            "type": "string",
            "minLength": 1,
            "maxLength": 18
          },
          "label": {
            "type": "string",
            "minLength": 1,
            "maxLength": 21
          },
          "value": {
            "type": "string",
            "minLength": 1,
            "maxLength": 23
          }
        },
        "required": [
          "id",
          "label",
          "value"
        ]
      }
    },
    overrides: {
      "type": "array",
      "minItems": 0,
      "maxItems": 12,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "scopeId": {
            "type": "string",
            "minLength": 1,
            "maxLength": 18
          },
          "settingId": {
            "type": "string",
            "minLength": 1,
            "maxLength": 18
          },
          "value": {
            "type": "string",
            "minLength": 1,
            "maxLength": 23
          }
        },
        "required": [
          "scopeId",
          "settingId",
          "value"
        ]
      }
    },
  },
  required: ["nodes","settings","overrides"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const nodes = validHierarchy(input.nodes, { min: fields.nodes.minItems, max: fields.nodes.maxItems, levels: 3, maxChildren: [3, 3, 0],
    noun: "scopes", validNode(item, field) {
      const schema = fields.nodes.items.properties;
      requireKnownFields(item, field, schema);
      requiredExactText(item.id, field + ".id", { max: schema.id.maxLength });
      if (item.parent !== undefined) requiredExactText(item.parent, field + ".parent", { max: schema.parent.maxLength });
      return { label: requiredText(item.label, field + ".label", { max: schema.label.maxLength }) };
    },
  });
  requireDistinctText(nodes.map(({ label }) => label), "scope labels");
  const parse = (name, run) => {
    const column = fields[name], schema = column.items.properties;
    return requireList(input[name], name, { min: column.minItems, max: column.maxItems }).map((item, i) => {
      const field = name + "[" + i + "]";
      requireKnownFields(item, field, schema);
      const text = (key, reader = requiredText) => reader(item[key], field + "." + key, { max: schema[key].maxLength });
      return run(text, (key) => text(key, requiredExactText));
    });
  };
  const settings = parse("settings", (get, exact) => ({ id: exact("id"), label: get("label"), value: get("value") }));
  requireDistinctText(settings.map(({ label }) => label), "setting labels");
  const settingIds = new Set(settings.map(({ id }) => id));
  if (settingIds.size !== settings.length) throw new TypeError("Setting IDs must be unique");
  const scopeIds = new Set(nodes.filter(({ parent }) => parent !== undefined).map(({ id }) => id));
  const overrides = parse("overrides", (get, exact) => ({ scopeId: exact("scopeId"), settingId: exact("settingId"), value: get("value") }));
  if (overrides.some(({ scopeId, settingId }) => !scopeIds.has(scopeId) || !settingIds.has(settingId))) throw new TypeError("Every override needs a known nonroot scope and setting");
  if (new Set(overrides.map(({ scopeId, settingId }) => JSON.stringify([scopeId, settingId]))).size !== overrides.length) throw new TypeError("A setting can be overridden only once per scope");
  return { ...presentationText(input), nodes, settings, overrides };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSettingInheritanceTraces(parameters, measureText, options, localize);
  return { body: React.createElement(SettingInheritanceTracesBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
