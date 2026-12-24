import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireKnownFields, requireDistinctText, requireList, requiredExactText, requiredText,
} from "svgdiagram-ai/kit";
import { SupplierReassignmentChainBody, layoutSupplierReassignmentChain } from "./matrix-supplier-reassignment-chain.jsx";

export const id = "matrix-supplier-reassignment-chain";
export const systemInstruction = `Give four distinct tasks, each with an id, name and exact supplierId for the original assignment. Copy the complete supplied list of four or five suppliers, each with an id and name. IDs are 1 to 18 characters; names are 1 to 21. Copy each explicitly eligible from task id and to supplier id pair. The supplier list, original assignments and eligibility pairs are separate source facts. Every original assignment must appear in the eligibility list and use a different supplier. Never add a supplier or eligibility pair to fill a gap after failure. Give the exact failedSupplierId of an originally assigned supplier. The renderer calculates the post-failure plan with one task per supplier, serving the maximum number of tasks and then minimizing assignments changed from the original. ${presentationInstruction("that names the coverage contingency")}`;
export const responseSchema = {
  type: "object", additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    tasks: {
      "type": "array",
      "description": "The four supplied tasks and their original assignments before any supplier fails.",
      "minItems": 4,
      "maxItems": 4,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "id": {
            "type": "string",
            "minLength": 1,
            "maxLength": 18
          },
          "name": {
            "type": "string",
            "minLength": 1,
            "maxLength": 21
          },
          "supplierId": {
            "type": "string",
            "minLength": 1,
            "maxLength": 18
          }
        },
        "required": [
          "id",
          "name",
          "supplierId"
        ]
      }
    },
    suppliers: {
      "type": "array",
      "description": "The complete supplied supplier list in source order. Copy its actual length, either four or five. Include every listed supplier, including one without eligibility, and never add an inferred supplier.",
      "minItems": 4,
      "maxItems": 5,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "id": {
            "type": "string",
            "minLength": 1,
            "maxLength": 18
          },
          "name": {
            "type": "string",
            "minLength": 1,
            "maxLength": 21
          }
        },
        "required": [
          "id",
          "name"
        ]
      }
    },
    edges: {
      "type": "array",
      "description": "The complete list of expressly supplied eligible task-to-supplier pairs. Original assignments must already be eligible. The post-failure plan is calculated separately from these pairs.",
      "minItems": 4,
      "maxItems": 20,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "properties": {
          "from": {
            "type": "string",
            "minLength": 1,
            "maxLength": 18
          },
          "to": {
            "type": "string",
            "minLength": 1,
            "maxLength": 18
          }
        },
        "required": [
          "from",
          "to"
        ]
      }
    },
    failedSupplierId: {"type": "string", "minLength": 1, "maxLength": 18},
  },
  required: ["tasks","suppliers","edges","failedSupplierId"],
};
export const options = { typography: DESIGN_STYLE_OPTIONS.typography };

export function validate(input) {
  const fields = responseSchema.properties;
  requireKnownFields(input, "parameters", fields);
  const list = (name, parse) => {
    const definition = fields[name];
    return requireList(input[name], name, { min: definition.minItems, max: definition.maxItems }).map((item, index) => {
      const field = name + "[" + index + "]";
      const itemFields = definition.items.properties;
      requireKnownFields(item, field, itemFields);
      const exact = (key) => requiredExactText(item[key], field + "." + key, { max: itemFields[key].maxLength });
      return parse(exact, (key) => requiredText(item[key], field + "." + key, { max: itemFields[key].maxLength }));
    });
  };
  const tasks = list("tasks", (id, text) => ({ id: id("id"), name: text("name"), supplierId: id("supplierId") }));
  const suppliers = list("suppliers", (id, text) => ({ id: id("id"), name: text("name") }));
  const taskIds = new Set(tasks.map(({ id }) => id));
  const supplierIds = new Set(suppliers.map(({ id }) => id));
  if (taskIds.size !== tasks.length || supplierIds.size !== suppliers.length) throw new TypeError("Task IDs and supplier IDs must be distinct in their own lists");
  requireDistinctText(tasks.map(({ name }) => name), "task names");
  requireDistinctText(suppliers.map(({ name }) => name), "supplier names");
  const edges = list("edges", (id) => ({ from: id("from"), to: id("to") }));
  if (edges.some(({ from, to }) => !taskIds.has(from) || !supplierIds.has(to))) throw new TypeError("Every eligible edge must join an exact task ID to an exact supplier ID");
  const edgeKey = (from, to) => JSON.stringify([from, to]);
  const allowed = new Set(edges.map(({ from, to }) => edgeKey(from, to)));
  if (allowed.size !== edges.length) throw new TypeError("Every eligibility pair appears once");
  if (tasks.some(({ id, supplierId }) => !allowed.has(edgeKey(id, supplierId)))) throw new TypeError("Original assignments must be eligible");
  const assigned = new Set(tasks.map(({ supplierId }) => supplierId));
  if (assigned.size !== tasks.length) throw new TypeError("Original assignments must use different suppliers");
  const failedSupplierId = requiredExactText(input.failedSupplierId, "failedSupplierId", { max: fields.failedSupplierId.maxLength });
  if (!assigned.has(failedSupplierId)) throw new TypeError("The failed supplier must be in the original assignment");
  return { ...presentationText(input), tasks, suppliers, edges, failedSupplierId };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSupplierReassignmentChain(parameters, measureText, options, localize);
  return { body: React.createElement(SupplierReassignmentChainBody, { layout }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}
export default { id, systemInstruction, responseSchema, options, validate, render };
