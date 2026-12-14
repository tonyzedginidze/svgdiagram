import ELK from "elkjs/lib/elk-api.js";
import ELKBundled from "elkjs/lib/elk.bundled.js";
import { fileURLToPath } from "node:url";

// One ELK engine serves every layout. In Bun it runs in an unref'd Web Worker; in Node.js (which has no global Worker)
// it uses the bundled in-process engine so CLI runs exit cleanly.
let engine;
export function elk() {
  if (!engine) {
    engine = typeof Worker === "function"
      ? new ELK({
          workerUrl: fileURLToPath(import.meta.resolve("elkjs/lib/elk-worker.min.js")),
          workerFactory: (url) => {
            const worker = new Worker(url);
            worker.unref();
            return worker;
          },
        })
      : new ELKBundled();
  }
  return engine;
}

// The options every layout starts from: left to right, links routed as orthogonal polylines, the same answer for the same input.
export const ELK_LAYOUT = Object.freeze({
  "elk.algorithm": "layered",
  "elk.direction": "RIGHT",
  "elk.edgeRouting": "ORTHOGONAL",
  "elk.padding": "[top=0,left=0,bottom=0,right=0]",
  "elk.randomSeed": "1",
  "elk.separateConnectedComponents": "false",
});

// ELK's spacing options for the gaps a layout names: between nodes of a layer (node), between layers (layer), from a node
// to a link running beside it (edgeNode), and between parallel links (link).
export function elkSpacing({ node, layer, edgeNode, link }) {
  return {
    "elk.spacing.nodeNode": String(node),
    "elk.layered.spacing.nodeNodeBetweenLayers": String(layer),
    "elk.layered.spacing.edgeNodeBetweenLayers": String(edgeNode),
    "elk.layered.spacing.edgeEdgeBetweenLayers": String(link),
  };
}

// A link's points, from the first to the last, as [x, y] pairs.
export function sectionPoints({ startPoint, bendPoints = [], endPoint }) {
  return [startPoint, ...bendPoints, endPoint].map(({ x, y }) => [x, y]);
}
