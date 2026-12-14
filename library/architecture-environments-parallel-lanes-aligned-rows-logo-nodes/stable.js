import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, NODE_ICON_INSTRUCTION, STABLE_RESPONSE_PROPERTIES, edgeSchema, nodeIds, nodeSchema, optionalText,
  presentationInstruction, presentationText, requireList, requireObject, requiredText, validEdges, validNode,
} from "svgdiagram-ai/kit";
import { LanesBody, layoutLaneRows } from "./architecture-environments-parallel-lanes-aligned-rows-logo-nodes.jsx";

export const id = "architecture-environments-parallel-lanes-aligned-rows-logo-nodes";

const LIMITS = Object.freeze({ lanes: [2, 4], rows: 4, nodes: [3, 12], edges: [1, 14], laneName: 24, id: 24, label: 24, description: 28, edgeLabel: 16 });

export const systemInstruction = `Show one system repeated in parallel lanes that are compared side by side, such as dev, staging, and production environments with promotion between them, region A, region B, and disaster recovery with replication between them, or blue and green stacks.
Give ${LIMITS.lanes[0]} to ${LIMITS.lanes[1]} lanes, in the order the system is promoted or copied from left to right; each has a short name (such as Staging) and an optional description of a few words (such as Release candidates or eu-west-1).
Give ${LIMITS.nodes[0]} to ${LIMITS.nodes[1]} nodes; each has a short unique id (such as stg-api), a label naming the component (such as API service or RDS Postgres), an optional description of a few words, one icon id, lane (the name of its lane exactly as given), and row (a whole number from 0 to ${LIMITS.rows - 1}, the zero-based row from the top). Components that correspond across lanes share a row, so the same component sits at the same height in every lane. Number the rows from 0 without gaps, in the order a request flows down through the lane (such as 0 for the web app, 1 for the API, 2 for the database). A lane holds at most one node per row, and may leave a row empty when it lacks that component.
Give ${LIMITS.edges[0]}–${LIMITS.edges[1]} edges, each from one node id to another, in one of two kinds: a link between the nodes of one row in neighboring lanes (promotion, replication, failover), which may carry a short label of 1–${LIMITS.edgeLabel} characters (such as Promote or Replicate), or a flow between nodes of one lane in neighboring rows, which has no label. Never link lanes that are not neighbors, nodes of different rows in different lanes, or rows that are not neighbors; keep one edge per node pair, in the direction the diagram needs to show.
Keep lane names, node ids and node labels to 1–${LIMITS.laneName} characters and each supplied description to 1–${LIMITS.description} characters. Optional content is omitted when absent; never supply empty text or null. Never invent addresses, regions, versions, counts, amounts or dates. Make every label and description specific: use the facts the request gives and your own knowledge to fill in what it leaves out. ${presentationInstruction("that names the system")}
${NODE_ICON_INSTRUCTION}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    lanes: {
      type: "array",
      minItems: LIMITS.lanes[0],
      maxItems: LIMITS.lanes[1],
      items: {
        type: "object",
        properties: {
          name: { type: "string", minLength: 1, maxLength: LIMITS.laneName },
          description: { type: "string", minLength: 1, maxLength: LIMITS.description },
        },
        required: ["name"],
      },
    },
    nodes: {
      type: "array",
      minItems: LIMITS.nodes[0],
      maxItems: LIMITS.nodes[1],
      items: nodeSchema(LIMITS, { lane: { type: "string", minLength: 1, maxLength: LIMITS.laneName }, row: { type: "integer", minimum: 0, maximum: LIMITS.rows - 1 } }),
    },
    edges: { type: "array", minItems: LIMITS.edges[0], maxItems: LIMITS.edges[1], items: edgeSchema(LIMITS, { labelled: true }) },
  },
  required: ["lanes", "nodes", "edges"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validLane(lane, index) {
  const field = `lanes[${index}]`;
  requireObject(lane, field);
  const description = optionalText(lane.description, `${field}.description`, { max: LIMITS.description });
  return { name: requiredText(lane.name, `${field}.name`, { max: LIMITS.laneName }), ...(description !== undefined && { description }) };
}

function validLaneNode(node, index, laneNames) {
  const field = `nodes[${index}]`;
  const valid = validNode(node, field, LIMITS);
  const lane = requiredText(node.lane, `${field}.lane`, { max: LIMITS.laneName });
  if (!laneNames.includes(lane)) throw new TypeError(`${field}.lane must be one of the lane names: ${laneNames.join(", ")}`);
  if (!Number.isInteger(node.row) || node.row < 0 || node.row >= LIMITS.rows) throw new TypeError(`${field}.row must be a whole number from 0 to ${LIMITS.rows - 1}, the zero-based row`);
  return { ...valid, lane, row: node.row };
}

function validPlacement(lanes, nodes) {
  const seats = new Set();
  for (const { id: nodeId, lane, row } of nodes) {
    const seat = `${lane}/${row}`;
    if (seats.has(seat)) throw new TypeError(`Lane ${lane} holds two nodes in row ${row} (one is ${nodeId}); give each node of a lane its own row`);
    seats.add(seat);
  }
  for (const { name } of lanes) {
    if (!nodes.some(node => node.lane === name)) throw new TypeError(`Lane ${name} must hold at least one node`);
  }
  const rows = new Set(nodes.map(node => node.row));
  for (let row = 0; row < Math.max(...rows); row += 1) {
    if (!rows.has(row)) throw new TypeError(`No lane has a node in row ${row}; number the rows from 0 without gaps`);
  }
}

function validLinks(edges, nodes, laneNames) {
  const nodeOf = new Map(nodes.map(node => [node.id, node]));
  for (const edge of edges) {
    const [from, to] = [nodeOf.get(edge.from), nodeOf.get(edge.to)];
    const laneSteps = Math.abs(laneNames.indexOf(from.lane) - laneNames.indexOf(to.lane)), rowSteps = Math.abs(from.row - to.row);
    const sameRow = rowSteps === 0 && laneSteps === 1, sameLane = laneSteps === 0 && rowSteps === 1;
    if (!sameRow && !sameLane) throw new TypeError(`Edge ${edge.from} to ${edge.to} must join nodes of the same row in neighboring lanes, or nodes of the same lane in neighboring rows; move a node into the row of its counterpart or drop the edge`);
    if (sameLane && edge.label) throw new TypeError(`Edge ${edge.from} to ${edge.to} joins rows of one lane and cannot carry a label; omit it`);
  }
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.lanes, "lanes", { min: LIMITS.lanes[0], max: LIMITS.lanes[1], noun: "lanes" });
  requireList(value.nodes, "nodes", { min: LIMITS.nodes[0], max: LIMITS.nodes[1], noun: "nodes" });
  requireList(value.edges, "edges", { min: LIMITS.edges[0], max: LIMITS.edges[1], noun: "edges" });
  const lanes = value.lanes.map(validLane);
  const laneNames = lanes.map(lane => lane.name);
  if (new Set(laneNames).size !== lanes.length) throw new TypeError("Every lane name must be unique");
  const nodes = value.nodes.map((node, index) => validLaneNode(node, index, laneNames));
  const edges = validEdges(value.edges, nodeIds(nodes), LIMITS, { labelled: true });
  validPlacement(lanes, nodes);
  validLinks(edges, nodes, laneNames);
  return { ...presentationText(value), lanes, nodes, edges };
}

export function render({ title, subtext, lanes, nodes, edges }, { measureText, options }) {
  const layout = layoutLaneRows({ lanes, nodes, edges }, measureText, options);
  return {
    body: React.createElement(LanesBody, { groups: lanes, nodes, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
