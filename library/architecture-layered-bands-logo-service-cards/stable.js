import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { LayersBody, layoutLayers } from "./architecture-layered-bands-logo-service-cards.jsx";

export const id = "architecture-layered-bands-logo-service-cards";

const LIMITS = Object.freeze({ layers: [2, 5], nodes: [2, 16], perLayer: 5, edges: [1, 20], layerName: 24, id: 24, label: 24, description: 28 });

export const systemInstruction = `Show a layered system architecture: two to five layers stacked from top to bottom, such as Clients, Edge, Services, and Data, each holding the components at that level, with arrows between components in neighboring layers, such as a web app's stack, a SaaS platform, or a mobile backend.
Give layers in order from the top (closest to the user) to the bottom (storage and infrastructure), each with a name of 1–24 characters. Give ${LIMITS.nodes[0]} to ${LIMITS.nodes[1]} nodes, one to ${LIMITS.perLayer} per layer; each has a unique id of 1–24 characters (such as api), a label of 1–24 characters naming the component (such as API gateway or Postgres), an independently optional description of 1–28 characters (such as Node.js on ECS or Primary database), one icon id, and layer, the name of its layer exactly as given. Every layer holds at least one node.
Give 1–20 edges for the calls or data flows between components: each goes from one node id to another in the layer directly above or below, pointing the way requests or data travel; never link nodes in the same layer or skip a layer. Keep only one edge per node pair, in the direction the diagram needs to show. Never invent amounts, counts, percentages or dates. Make every label and description specific: use the facts the request gives and your own knowledge to fill in what it leaves out. ${presentationInstruction("that names the system")}
Icons: use the logo from thesvg-color for every named product, company, or technology, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:postgresql, thesvg-color:redis, thesvg-color:cloudflare, thesvg-color:react-light, thesvg-color:kubernetes). Logo names spell dots out (thesvg-color:nextdotjs, thesvg-color:nodedotjs), and single cloud services such as S3 or Lambda have no logo of their own: use thesvg-color:aws or a Tabler icon. Use a Tabler icon for generic components (such as tabler:device-mobile, tabler:world, tabler:server, tabler:database, tabler:lock).`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    layers: {
      type: "array",
      minItems: LIMITS.layers[0],
      maxItems: LIMITS.layers[1],
      items: { type: "object", properties: { name: { type: "string", minLength: 1, maxLength: LIMITS.layerName } }, required: ["name"] },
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
          layer: { type: "string", minLength: 1, maxLength: LIMITS.layerName },
        },
        required: ["id", "label", "icon", "layer"],
      },
    },
    edges: {
      type: "array",
      minItems: LIMITS.edges[0],
      maxItems: LIMITS.edges[1],
      items: {
        type: "object",
        properties: { from: { type: "string", minLength: 1, maxLength: LIMITS.id }, to: { type: "string", minLength: 1, maxLength: LIMITS.id } },
        required: ["from", "to"],
      },
    },
  },
  required: ["layers", "nodes", "edges"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validNode(node, index, layerNames) {
  const field = `nodes[${index}]`;
  requireObject(node, field);
  const layer = requiredText(node.layer, `${field}.layer`, { max: LIMITS.layerName });
  if (!layerNames.includes(layer)) throw new TypeError(`${field}.layer must be one of the layer names: ${layerNames.join(", ")}`);
  const description = optionalText(node.description, `${field}.description`, { max: LIMITS.description });
  return {
    id: requiredText(node.id, `${field}.id`, { max: LIMITS.id }),
    label: requiredText(node.label, `${field}.label`, { max: LIMITS.label }),
    ...(description !== undefined && { description }),
    icon: requiredIcon(node.icon, `${field}.icon`),
    layer,
  };
}

function validEdge(edge, index, layerOf) {
  const field = `edges[${index}]`;
  requireObject(edge, field);
  const from = requiredText(edge.from, `${field}.from`, { max: LIMITS.id });
  const to = requiredText(edge.to, `${field}.to`, { max: LIMITS.id });
  for (const end of [from, to]) if (!layerOf.has(end)) throw new TypeError(`${field} names ${end}, which is not a node id`);
  if (Math.abs(layerOf.get(from) - layerOf.get(to)) !== 1) throw new TypeError(`${field} must join nodes in neighboring layers; ${from} and ${to} are not`);
  return { from, to };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.layers, "layers", { min: LIMITS.layers[0], max: LIMITS.layers[1], noun: "layers" });
  requireList(value.nodes, "nodes", { min: LIMITS.nodes[0], max: LIMITS.nodes[1], noun: "nodes" });
  requireList(value.edges, "edges", { min: LIMITS.edges[0], max: LIMITS.edges[1], noun: "edges" });
  const layers = value.layers.map((layer, index) => ({ name: requiredText(requireObject(layer, `layers[${index}]`).name, `layers[${index}].name`, { max: LIMITS.layerName }) }));
  const layerNames = layers.map((layer) => layer.name);
  if (new Set(layerNames).size !== layers.length) throw new TypeError("Every layer name must be unique");
  const nodes = value.nodes.map((node, index) => validNode(node, index, layerNames));
  const layerOf = new Map(nodes.map((node) => [node.id, layerNames.indexOf(node.layer)]));
  if (layerOf.size !== nodes.length) throw new TypeError("Every node id must be unique");
  for (const name of layerNames) {
    const count = nodes.filter((node) => node.layer === name).length;
    if (!count || count > LIMITS.perLayer) throw new TypeError(`Layer ${name} must hold 1–${LIMITS.perLayer} nodes, not ${count}`);
  }
  const edges = value.edges.map((edge, index) => validEdge(edge, index, layerOf));
  const pairs = new Set(edges.map((edge) => JSON.stringify([edge.from, edge.to].sort())));
  if (pairs.size !== edges.length) throw new TypeError("Two edges join the same pair of nodes; keep one");
  return { ...presentationText(value), layers, nodes, edges };
}

export function render({ title, subtext, layers, nodes, edges }, { measureText, options }) {
  const layout = layoutLayers({ layers, nodes, edges }, measureText, options);
  return {
    body: React.createElement(LayersBody, { layers, nodes, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
