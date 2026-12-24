import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { TransferBalanceRingBody, layoutTransferBalanceRing } from "./chart-directed-transfer-balance-ring.jsx";

export const id = "chart-directed-transfer-balance-ring";
export const systemInstruction = `Show who sends and receives an additive quantity and reconcile each participant's net change. Use for warehouse stock transfers, reassigned work or interdepartmental allocations. Supply one common unit up to 12 characters. Give 3 to 5 distinct nodes with exact case-sensitive ids up to 15 characters (start with a letter and use letters, digits, underscore or hyphen after it), and distinct labels up to 20 characters. Give 4 to 12 directed edges with exact from and to ids for two different supplied nodes and a whole count from 1 to 100000. Supply a single total for each directed pair. Keep opposite directions separate and include only participants with at least one transfer. Never invent a count or connection. ${presentationInstruction("that names the transferred units")}`;
const IDENTIFIER = /^[A-Za-z][A-Za-z0-9_-]{0,14}$/;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: {"type": "string", "minLength": 1, "maxLength": 12},
    nodes: {
      "type": "array",
      "minItems": 3,
      "maxItems": 5,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "id": {
            "type": "string",
            "pattern": IDENTIFIER.source,
            "maxLength": 15
          },
          "label": {
            "type": "string",
            "minLength": 1,
            "maxLength": 20
          }
        },
        "required": [
          "id",
          "label"
        ]
      }
    },
    edges: {
      "type": "array",
      "minItems": 4,
      "maxItems": 12,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "from": {
            "type": "string",
            "pattern": IDENTIFIER.source,
            "maxLength": 15
          },
          "to": {
            "type": "string",
            "pattern": IDENTIFIER.source,
            "maxLength": 15
          },
          "count": {
            "type": "integer",
            "minimum": 1,
            "maximum": 100000
          }
        },
        "required": [
          "from",
          "to",
          "count"
        ]
      }
    },
  },
  required: ["unit","nodes","edges"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const unit = requiredText(input.unit, "unit", { max: fields.unit.maxLength });
  const schema = fields.nodes.items.properties;
  const nodes = requireList(input.nodes, "nodes", { min: fields.nodes.minItems, max: fields.nodes.maxItems, noun: "participants" }).map((entry, i) => {
    const field = "nodes[" + i + "]";
    requireKnownFields(entry, field, schema);
    const id = requiredExactText(entry.id, field + ".id", { max: schema.id.maxLength });
    if (!IDENTIFIER.test(id)) throw new TypeError(field + " needs a valid id");
    return { id, label: requiredText(entry.label, field + ".label", { max: schema.label.maxLength }) };
  });
  const ids = new Set(nodes.map(({ id }) => id));
  if (ids.size !== nodes.length) throw new TypeError("Transfer node ids must be distinct");
  requireDistinctText(nodes.map(({ label }) => label), "participant labels");
  const edgeSchema = fields.edges.items.properties;
  const edges = requireList(input.edges, "edges", { min: fields.edges.minItems, max: fields.edges.maxItems, noun: "directed transfers" }).map((entry, i) => {
    const field = "edges[" + i + "]";
    requireKnownFields(entry, field, edgeSchema);
    const from = requiredExactText(entry.from, field + ".from", { max: edgeSchema.from.maxLength });
    const to = requiredExactText(entry.to, field + ".to", { max: edgeSchema.to.maxLength });
    if (from === to || !ids.has(from) || !ids.has(to)) throw new TypeError(field + " must join two different supplied nodes");
    return { from, to, count: requiredNumber(entry.count, field + ".count", { min: edgeSchema.count.minimum, max: edgeSchema.count.maximum, integer: true }) };
  });
  if (new Set(edges.map(({ from, to }) => from + ":" + to)).size !== edges.length) throw new TypeError("Supply only one total for a directed pair");
  if (nodes.some(({ id }) => !edges.some(({ from, to }) => from === id || to === id))) throw new TypeError("Every supplied node must participate in a transfer");
  return { ...presentationText(input), unit, nodes, edges };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutTransferBalanceRing(parameters, measureText, options, localize);
  return { body: React.createElement(TransferBalanceRingBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
