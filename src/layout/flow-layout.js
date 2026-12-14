import dagre from "@dagrejs/dagre";

const MIN_NODE_WIDTH = 144;
const NODE_HEIGHT = 72;
const HORIZONTAL_PADDING = 32;
const FOOTER_RIGHT_PADDING = 12;
const FOOTER_STATUS_GAP = 8;
const STATUS_PILL_WIDTH = 52;
const STATUS_TEXT_PADDING = 12;
const DIRECTIONS = new Set(["LR", "TB"]);

function measuredWidth(measureText, text, options, stageId) {
  const width = measureText(text, options);
  if (!Number.isFinite(width) || width < 0) {
    throw new RangeError(`Invalid measured width for stage ${stageId}`);
  }
  return width;
}

export function layoutFlow(stages, { measureText, direction = "LR" } = {}) {
  if (!Array.isArray(stages) || stages.length < 3 || stages.length > 6) {
    throw new RangeError("Flow layout requires between 3 and 6 stages");
  }
  if (typeof measureText !== "function") {
    throw new TypeError("Flow layout requires a measureText function");
  }
  if (!DIRECTIONS.has(direction)) {
    throw new RangeError(`Unsupported flow direction: ${direction}`);
  }

  const stageIds = new Set();
  const nodes = stages.map((stage) => {
    if (!stage || typeof stage.id !== "string" || !stage.id || typeof stage.label !== "string") {
      throw new TypeError("Each stage requires a non-empty string id and string label");
    }
    if (stageIds.has(stage.id)) {
      throw new RangeError(`Duplicate stage id: ${stage.id}`);
    }
    stageIds.add(stage.id);

    const labelWidth = measuredWidth(measureText, stage.label, { size: 13, weight: 700, letterSpacing: -0.2 }, stage.id);
    const caption = stage.caption ?? stage.detail;
    const footerLeft = stage.icon ? 27 : 12;
    const captionWidth = caption
      ? measuredWidth(measureText, caption, { size: 10, weight: 400 }, stage.id)
      : 0;
    const statusWidth = stage.status
      ? measuredWidth(measureText, stage.status, { size: 8, weight: 700, letterSpacing: 0.3 }, stage.id)
      : 0;
    const showStatusPill = Boolean(stage.status) && statusWidth <= STATUS_PILL_WIDTH - STATUS_TEXT_PADDING;
    const footerWidth = footerLeft + captionWidth + FOOTER_RIGHT_PADDING
      + (showStatusPill ? FOOTER_STATUS_GAP + STATUS_PILL_WIDTH : 0);

    return {
      id: stage.id,
      label: stage.label,
      width: Math.max(MIN_NODE_WIDTH, labelWidth + HORIZONTAL_PADDING, footerWidth),
      height: NODE_HEIGHT,
      showStatusPill,
    };
  });

  const graph = new dagre.graphlib.Graph();
  graph.setGraph({ rankdir: direction, nodesep: 40, ranksep: 56, marginx: 24, marginy: 24 });
  graph.setDefaultEdgeLabel(() => ({}));
  for (const node of nodes) {
    graph.setNode(node.id, { width: node.width, height: node.height });
  }
  for (let index = 1; index < nodes.length; index++) {
    graph.setEdge(nodes[index - 1].id, nodes[index].id);
  }

  dagre.layout(graph);

  return {
    width: graph.graph().width,
    height: graph.graph().height,
    nodes: nodes.map((node) => {
      const { x, y } = graph.node(node.id);
      return { ...node, x, y };
    }),
    edges: nodes.slice(1).map((node, index) => ({
      from: nodes[index].id,
      to: node.id,
      points: graph.edge(nodes[index].id, node.id).points.map(({ x, y }) => ({ x, y })),
    })),
  };
}
