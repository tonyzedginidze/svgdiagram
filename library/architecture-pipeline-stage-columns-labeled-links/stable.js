import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { MAX_LINKS_PER_SIDE, PipelineBody, layoutPipeline } from "./architecture-pipeline-stage-columns-labeled-links.jsx";

export const id = "architecture-pipeline-stage-columns-labeled-links";

const LIMITS = Object.freeze({ stages: [2, 5], perStage: 4, nodes: [2, 15], edges: [1, 18], stageName: 24, id: 24, label: 24, description: 28, edgeLabel: 16 });

export const systemInstruction = `Show a data pipeline: data moving left to right through two to five stages, such as Sources, Ingestion, Processing, Storage, and Consumers, with the tools at each stage and arrows for what flows between them, such as an analytics stack, an ETL or ELT pipeline, an event streaming setup, or an ML feature pipeline.
Give stages in the order data moves, each with a short name. Give ${LIMITS.nodes[0]} to ${LIMITS.nodes[1]} nodes, one to ${LIMITS.perStage} per stage; each has a short unique id (such as kafka), a label naming the tool or system (such as Kafka or Snowflake), an optional description of a few words (such as Clickstream topics), one icon id, and stage, the name of its stage exactly as given. Every stage holds at least one node.
Give edges for the data flows, each from a node to a node in the very next stage, never backward or skipping a stage; a node sends at most ${MAX_LINKS_PER_SIDE} edges and receives at most ${MAX_LINKS_PER_SIDE}. Label an edge with a few words for what flows or how (such as CDC events, Hourly batch, or Parquet files) when that adds information. Never invent rates, dates, counts, or amounts. Descriptions and edge labels are independently optional; omit them when they add no information. Make every label and description specific: use the facts the request gives and your own knowledge to fill in what it leaves out. ${presentationInstruction("that names the pipeline")}
Icons: use the logo from thesvg-color for every named product, company, or technology, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:kafka, thesvg-color:snowflake, thesvg-color:apache-airflow, thesvg-color:databricks, thesvg-color:postgresql, thesvg-color:looker, thesvg-color:google-bigquery). Logo names spell dots out (thesvg-color:nodedotjs), and single cloud services such as S3 or Lambda have no logo of their own: use thesvg-color:aws or a Tabler icon. Use a Tabler icon for generic parts (such as tabler:database, tabler:file-spreadsheet, tabler:api, tabler:chart-bar, tabler:brain).`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: {
      type: "array",
      minItems: LIMITS.stages[0],
      maxItems: LIMITS.stages[1],
      items: { type: "object", properties: { name: { type: "string", minLength: 1, maxLength: LIMITS.stageName } }, required: ["name"] },
    },
    nodes: {
      type: "array",
      minItems: LIMITS.nodes[0],
      maxItems: LIMITS.nodes[1],
      items: {
        type: "object",
        properties: {
          id: { type: "string", minLength: 1, maxLength: LIMITS.id },
          label: { type: "string", minLength: 1, maxLength: LIMITS.label },
          description: { type: "string", minLength: 1, maxLength: LIMITS.description },
          icon: { type: "string", minLength: 1, maxLength: 64 },
          stage: { type: "string", minLength: 1, maxLength: LIMITS.stageName },
        },
        required: ["id", "label", "icon", "stage"],
      },
    },
    edges: {
      type: "array",
      minItems: LIMITS.edges[0],
      maxItems: LIMITS.edges[1],
      items: {
        type: "object",
        properties: {
          from: { type: "string", minLength: 1, maxLength: LIMITS.id },
          to: { type: "string", minLength: 1, maxLength: LIMITS.id },
          label: { type: "string", minLength: 1, maxLength: LIMITS.edgeLabel },
        },
        required: ["from", "to"],
      },
    },
  },
  required: ["stages", "nodes", "edges"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validNode(node, index, stageNames) {
  const field = `nodes[${index}]`;
  requireObject(node, field);
  const stage = requiredText(node.stage, `${field}.stage`, { max: LIMITS.stageName });
  if (!stageNames.includes(stage)) throw new TypeError(`${field}.stage must be one of the stage names: ${stageNames.join(", ")}`);
  const description = optionalText(node.description, `${field}.description`, { max: LIMITS.description });
  return {
    id: requiredText(node.id, `${field}.id`, { max: LIMITS.id }),
    label: requiredText(node.label, `${field}.label`, { max: LIMITS.label }),
    ...(description !== undefined && { description }),
    icon: requiredIcon(node.icon, `${field}.icon`),
    stage,
  };
}

function validEdge(edge, index, stageOf) {
  const field = `edges[${index}]`;
  requireObject(edge, field);
  const from = requiredText(edge.from, `${field}.from`, { max: LIMITS.id });
  const to = requiredText(edge.to, `${field}.to`, { max: LIMITS.id });
  for (const end of [from, to]) if (!stageOf.has(end)) throw new TypeError(`${field} names ${end}, which is not a node id`);
  if (stageOf.get(to) !== stageOf.get(from) + 1) throw new TypeError(`${field} must go from a node to a node in the very next stage; ${from} to ${to} does not`);
  const label = optionalText(edge.label, `${field}.label`, { max: LIMITS.edgeLabel });
  return { from, to, ...(label !== undefined && { label }) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.stages, "stages", { min: LIMITS.stages[0], max: LIMITS.stages[1], noun: "stages" });
  requireList(value.nodes, "nodes", { min: LIMITS.nodes[0], max: LIMITS.nodes[1], noun: "nodes" });
  requireList(value.edges, "edges", { min: LIMITS.edges[0], max: LIMITS.edges[1], noun: "edges" });
  const stages = value.stages.map((stage, index) => ({ name: requiredText(requireObject(stage, `stages[${index}]`).name, `stages[${index}].name`, { max: LIMITS.stageName }) }));
  const stageNames = stages.map((stage) => stage.name);
  if (new Set(stageNames).size !== stages.length) throw new TypeError("Every stage name must be unique");
  const nodes = value.nodes.map((node, index) => validNode(node, index, stageNames));
  const stageOf = new Map(nodes.map((node) => [node.id, stageNames.indexOf(node.stage)]));
  if (stageOf.size !== nodes.length) throw new TypeError("Every node id must be unique");
  for (const name of stageNames) {
    const count = nodes.filter((node) => node.stage === name).length;
    if (!count || count > LIMITS.perStage) throw new TypeError(`Stage ${name} must hold 1–${LIMITS.perStage} nodes, not ${count}`);
  }
  const edges = value.edges.map((edge, index) => validEdge(edge, index, stageOf));
  if (new Set(edges.map((edge) => JSON.stringify([edge.from, edge.to]))).size !== edges.length) throw new TypeError("Two edges join the same pair of nodes; keep one");
  for (const node of nodes) {
    for (const side of ["from", "to"]) {
      if (edges.filter((edge) => edge[side] === node.id).length > MAX_LINKS_PER_SIDE) {
        throw new TypeError(`${node.id} ${side === "from" ? "sends" : "receives"} more than ${MAX_LINKS_PER_SIDE} edges`);
      }
    }
  }
  return { ...presentationText(value), stages, nodes, edges };
}

export function render({ title, subtext, stages, nodes, edges }, { measureText, options }) {
  const layout = layoutPipeline({ stages, nodes, edges }, measureText, options);
  return {
    body: React.createElement(PipelineBody, { stages, nodes, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
