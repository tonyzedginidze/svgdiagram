import React from "react";
import {
  STABLE_RESPONSE_PROPERTIES,
  presentationText,
  presentationInstruction,
  requireKnownFields,
  requireList,
  requiredText,
  requiredExactText,
  requireDistinctText,
  requireChoice,
} from "svgdiagram-ai/kit";
import {
  layoutDiagram,
  DiagramBody,
} from "./matrix-needs-response-correlations-roof.jsx";
export const id = "matrix-needs-response-correlations-roof";
const text = (maxLength) => ({ type: "string", minLength: 1, maxLength });
const identity = text(24);
export const systemInstruction =
  "Show a rectangular contribution map under a triangular pairwise response-correlation roof sharing exactly the same columns. Supply rowAxis and columnAxis up to 24 characters, two to four rows and three to five columns, each internal id up to 24 and name up to 22 characters. Cells reference exact row and column ids and mark a proposed contribution. Edges reference two different column ids, each pair once, with kind reinforce or tension. codes contains exactly three entries A,B,C with label up to 24 characters: contribution, reinforce and tension respectively. Footnote up to 90 characters explains that omitted marks are unspecified, not proven absent. No inferred relationships or scores. " +
  presentationInstruction("that names the planned contribution map");
const nodeProperties = { id: identity, name: text(22) },
  cellProperties = { row: identity, column: identity },
  edgeProperties = {
    from: identity,
    to: identity,
    kind: { type: "string", enum: ["reinforce", "tension"] },
  },
  codeProperties = {
    code: { type: "string", enum: ["A", "B", "C"] },
    label: text(24),
  };
const records = (properties, minItems, maxItems) => ({
  type: "array",
  minItems,
  maxItems,
  items: {
    type: "object",
    additionalProperties: false,
    properties,
    required: Object.keys(properties),
  },
});
export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    rowAxis: text(24),
    columnAxis: text(24),
    footnote: text(90),
    rows: records(nodeProperties, 2, 4),
    columns: records(nodeProperties, 3, 5),
    cells: records(cellProperties, 1, 20),
    edges: records(edgeProperties, 0, 10),
    codes: records(codeProperties, 3, 3),
  },
  required: [
    "rowAxis",
    "columnAxis",
    "footnote",
    "rows",
    "columns",
    "cells",
    "edges",
    "codes",
  ],
};
export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const nodes = (key) =>
    requireList(value[key], key, {
      min: key === "rows" ? 2 : 3,
      max: key === "rows" ? 4 : 5,
      noun: key,
    }).map((n, i) => {
      requireKnownFields(n, `${key}[${i}]`, nodeProperties);
      return {
        id: requiredExactText(n.id, `${key}[${i}].id`, { max: 24 }),
        name: requiredText(n.name, `${key}[${i}].name`, { max: 22 }),
      };
    });
  const rows = nodes("rows"),
    columns = nodes("columns");
  for (const [key, list] of [
    ["rows", rows],
    ["columns", columns],
  ]) {
    if (new Set(list.map((n) => n.id)).size !== list.length)
      throw new TypeError(`Duplicate ${key} identities`);
    requireDistinctText(
      list.map((n) => n.name),
      `${key} names`,
    );
  }
  const cells = requireList(value.cells, "cells", {
    min: 1,
    max: 20,
    noun: "cells",
  }).map((c, i) => {
    requireKnownFields(c, `cells[${i}]`, cellProperties);
    const row = requiredExactText(c.row, `cells[${i}].row`, { max: 24 }),
      column = requiredExactText(c.column, `cells[${i}].column`, { max: 24 });
    if (
      !rows.some((n) => n.id === row) ||
      !columns.some((n) => n.id === column)
    )
      throw new TypeError(
        "Cell must refer to exact supplied row and column identities",
      );
    return { row, column };
  });
  if (
    new Set(cells.map((c) => JSON.stringify([c.row, c.column]))).size !==
    cells.length
  )
    throw new TypeError("Each cell appears once");
  const edges = requireList(value.edges, "edges", {
    min: 0,
    max: 10,
    noun: "edges",
  }).map((e, i) => {
    requireKnownFields(e, `edges[${i}]`, edgeProperties);
    const from = requiredExactText(e.from, `edges[${i}].from`, { max: 24 }),
      to = requiredExactText(e.to, `edges[${i}].to`, { max: 24 });
    if (
      from === to ||
      !columns.some((n) => n.id === from) ||
      !columns.some((n) => n.id === to)
    )
      throw new TypeError(
        "Roof pairs must reference distinct exact column identities",
      );
    return {
      from,
      to,
      kind: requireChoice(e.kind, `edges[${i}].kind`, ["reinforce", "tension"]),
    };
  });
  if (
    new Set(edges.map((e) => JSON.stringify([e.from, e.to].sort()))).size !==
    edges.length
  )
    throw new TypeError("Each unordered roof pair appears once");
  const codes = requireList(value.codes, "codes", {
    min: 3,
    max: 3,
    noun: "codes",
  }).map((c, i) => {
    requireKnownFields(c, `codes[${i}]`, codeProperties);
    return {
      code: requireChoice(c.code, `codes[${i}].code`, ["A", "B", "C"]),
      label: requiredText(c.label, `codes[${i}].label`, { max: 24 }),
    };
  });
  if (new Set(codes.map((c) => c.code)).size !== 3)
    throw new TypeError("All three code roles are required");
  return {
    ...presentationText(value),
    rowAxis: requiredText(value.rowAxis, "rowAxis", { max: 24 }),
    columnAxis: requiredText(value.columnAxis, "columnAxis", { max: 24 }),
    footnote: requiredText(value.footnote, "footnote", { max: 90 }),
    rows,
    columns,
    cells,
    edges,
    codes,
  };
}
export function render(parameters, { measureText }) {
  const layout = layoutDiagram(parameters, measureText);
  return {
    body: React.createElement(DiagramBody, { layout }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}
export default { id, systemInstruction, responseSchema, validate, render };
