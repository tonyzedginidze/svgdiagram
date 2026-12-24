import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  equalAmountSums,
  optionalUnit,
  orderColumns,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredExactText,
  requiredNumber,
  requiredText,
  sumAmounts,
} from "svgdiagram-ai/kit";
import { StationFlowsBody, layoutStationFlows } from "./chart-isometric-station-platforms-floor-volume-ribbons.jsx";

export const id = "chart-isometric-station-platforms-floor-volume-ribbons";

const LIMITS = Object.freeze({ stages: { min: 2, max: 4 }, nodes: { min: 3, max: 9 }, perStage: 3, edges: { min: 2, max: 12 }, name: 18, id: 24, label: 18, valueLabel: 40, unit: 12 });

export const systemInstruction = `Show one measured quantity moving through a chain of stages as an isometric floor: each stage is a column of station platforms, left to right in the order the quantity travels, and every supplied volume between two stations is a flat ribbon on the floor whose width is exactly that volume on one shared scale. Suits supply chain volumes from suppliers through plants to stores, data moving between systems in a pipeline, or students moving from intake routes through programmes into destinations.
Give ${LIMITS.stages.min} to ${LIMITS.stages.max} stages in travel order, each with a name of up to ${LIMITS.name} characters.
Give ${LIMITS.nodes.min} to ${LIMITS.nodes.max} nodes, one to ${LIMITS.perStage} per stage; each has a short unique id that edges refer to, a label of up to ${LIMITS.label} characters naming the station, and stage, the name of its stage exactly as given.
Give ${LIMITS.edges.min} to ${LIMITS.edges.max} edges, each with from and to node ids and value, the exact supplied positive volume moved; every edge runs from a node in one stage to a node in the next stage, never inside a stage, backwards or skipping a stage, with one edge per node pair. Every node has at least one edge, and every node in a middle stage passes on exactly the total it receives. The diagram orders the stations inside each stage itself and rejects links that cannot be drawn without crossing.
Give valueLabel of up to ${LIMITS.valueLabel} characters naming the measured quantity in the request's terms, and an optional unit of up to ${LIMITS.unit} characters for the supplied common unit. Station totals derive from the ribbons. Never invent volumes, balance missing flows or estimate amounts. ${presentationInstruction("that names the measured flow")}`;

const stageProperties = { name: { type: "string", minLength: 1, maxLength: LIMITS.name } };
const nodeProperties = {
  id: { type: "string", minLength: 1, maxLength: LIMITS.id },
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  stage: { type: "string", minLength: 1, maxLength: LIMITS.name },
};
const edgeProperties = {
  from: { type: "string", minLength: 1, maxLength: LIMITS.id },
  to: { type: "string", minLength: 1, maxLength: LIMITS.id },
  value: { type: "number", exclusiveMinimum: 0 },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    stages: { type: "array", minItems: LIMITS.stages.min, maxItems: LIMITS.stages.max, items: { type: "object", additionalProperties: false, properties: stageProperties, required: ["name"] } },
    nodes: { type: "array", minItems: LIMITS.nodes.min, maxItems: LIMITS.nodes.max, items: { type: "object", additionalProperties: false, properties: nodeProperties, required: ["id", "label", "stage"] } },
    edges: { type: "array", minItems: LIMITS.edges.min, maxItems: LIMITS.edges.max, items: { type: "object", additionalProperties: false, properties: edgeProperties, required: ["from", "to", "value"] } },
    valueLabel: { type: "string", minLength: 1, maxLength: LIMITS.valueLabel },
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
  },
  required: ["stages", "nodes", "edges", "valueLabel"],
};

export const options = {
  finish: DESIGN_STYLE_OPTIONS.finish,
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const stages = requireList(value.stages, "stages", { ...LIMITS.stages, noun: "stages" }).map((stage, index) => {
    requireObject(stage, `stages[${index}]`);
    requireKnownFields(stage, `stages[${index}]`, stageProperties);
    return { name: requiredExactText(stage.name, `stages[${index}].name`, { max: LIMITS.name }) };
  });
  const stageNames = stages.map((stage) => stage.name);
  requireDistinctText(stageNames, "stage names");
  const nodes = requireList(value.nodes, "nodes", { ...LIMITS.nodes, noun: "stations" }).map((node, index) => {
    const field = `nodes[${index}]`;
    requireObject(node, field);
    requireKnownFields(node, field, nodeProperties);
    const stage = requiredExactText(node.stage, `${field}.stage`, { max: LIMITS.name });
    if (!stageNames.includes(stage)) throw new TypeError(`${field}.stage must be one of the stage names: ${stageNames.join(", ")}`);
    return { id: requiredExactText(node.id, `${field}.id`, { max: LIMITS.id }), label: requiredText(node.label, `${field}.label`, { max: LIMITS.label }), stage };
  });
  if (new Set(nodes.map((node) => node.id)).size !== nodes.length) throw new TypeError("nodes ids must be unique");
  requireDistinctText(nodes.map((node) => node.label), "station labels");
  for (const name of stageNames) {
    const count = nodes.filter((node) => node.stage === name).length;
    if (count < 1 || count > LIMITS.perStage) throw new TypeError(`Stage ${name} must hold 1–${LIMITS.perStage} stations`);
  }
  const stageOf = new Map(nodes.map((node) => [node.id, stageNames.indexOf(node.stage)]));
  const pairs = new Set();
  const edges = requireList(value.edges, "edges", { ...LIMITS.edges, noun: "flows" }).map((edge, index) => {
    const field = `edges[${index}]`;
    requireObject(edge, field);
    requireKnownFields(edge, field, edgeProperties);
    const from = requiredExactText(edge.from, `${field}.from`, { max: LIMITS.id }), to = requiredExactText(edge.to, `${field}.to`, { max: LIMITS.id });
    for (const [end, ref] of [["from", from], ["to", to]]) if (!stageOf.has(ref)) throw new TypeError(`${field}.${end} must be one of the node ids`);
    if (stageOf.get(to) !== stageOf.get(from) + 1) throw new TypeError(`${field} runs from ${from} to ${to}; every flow must run from a station in one stage to a station in the next stage`);
    const pair = JSON.stringify([from, to]);
    if (pairs.has(pair)) throw new TypeError(`${field} repeats the flow from ${from} to ${to}`);
    pairs.add(pair);
    const volume = requiredNumber(edge.value, `${field}.value`);
    if (!(volume > 0)) throw new TypeError(`${field}.value must be a positive volume`);
    return { from, to, value: volume };
  });
  const cohort = sumAmounts(edges.filter(edge => stageOf.get(edge.from) === 0).map(edge => edge.value));
  if (!(cohort > 0 && Number.isFinite(cohort))) throw new TypeError("The common flow total at the first stage must be positive and finite");
  const last = stageNames.length - 1;
  for (const node of nodes) {
    const incoming = edges.filter((edge) => edge.to === node.id).map((edge) => edge.value);
    const outgoing = edges.filter((edge) => edge.from === node.id).map((edge) => edge.value);
    const stage = stageOf.get(node.id);
    if (stage > 0 && !incoming.length) throw new TypeError(`Station ${node.id} receives no flow; every station after the first stage needs an incoming flow`);
    if (stage < last && !outgoing.length) throw new TypeError(`Station ${node.id} sends no flow; every station before the last stage needs an outgoing flow`);
    if (stage > 0 && stage < last && !equalAmountSums(incoming, outgoing)) {
      throw new TypeError(`Station ${node.id} receives ${sumAmounts(incoming)} but sends ${sumAmounts(outgoing)}; every middle station must pass on exactly what it receives`);
    }
  }
  const members = stageNames.map((name) => nodes.filter((node) => node.stage === name).map((node) => node.id));
  const { crossings } = orderColumns(members, edges.map(({ from, to }) => [from, to]), stageNames.map((name) => `stage ${name}`));
  if (crossings) throw new TypeError(`Whatever the order of the stations inside their stages, ${crossings} supplied flows between neighboring stages cross; this composition cannot draw those exact flows without crossings`);
  const unit = optionalUnit(value.unit, "unit", { max: LIMITS.unit });
  return {
    ...presentationText(value),
    stages,
    nodes,
    edges,
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LIMITS.valueLabel }),
    ...(unit !== undefined && { unit }),
  };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutStationFlows(parameters, measureText, options, localize);
  return { body: React.createElement(StationFlowsBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
