import {
  LABEL_GAP, PanelColumnsBody, cardShadowReach, labelledLink, measureNodeCards, measurePill, styleGeometry, styleText, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const NODE_TEXT = Object.freeze({ minWidth: 96, maxWidth: 144, wordCap: 400 });
const HEADER = Object.freeze({ wordCap: 420 });
// panelGap: the least space between two lanes; rowGap: the least space between two rows; clearance: between a link's end and
// its card; stub: the least line left either side of a label.
const LINK = Object.freeze({ panelGap: 24, rowGap: 40, clearance: 8, stub: 14 });

// Lays the same components out in parallel lanes, one panel per lane, every row at one height in all lanes. A link between
// neighboring lanes is a straight arrow along its row with its label centered between the cards; a link between neighboring
// rows is a straight arrow down or up the lane. Returns the layout PanelColumnsBody draws.
// lanes: { name, description? } in order; nodes: { id, label, description?, icon, lane, row } (lane is a lane name, row a
// zero-based row, one node per lane and row); edges: { from, to, label? } between nodes of one row in neighboring lanes or
// of one lane in neighboring rows; only the former carry a label.
export function layoutLaneRows({ lanes, nodes, edges }, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options);
  const shadow = cardShadowReach(options);
  const padding = treatment.padding;
  const { blocks, width: nodeWidth, height: nodeHeight } = measureNodeCards(nodes, { measureText, options, text: NODE_TEXT });
  const cardWidth = nodeWidth - shadow, cardHeight = nodeHeight - shadow;
  const headers = lanes.map(lane => wrapTitleBlock({ title: lane.name, description: lane.description }, { maxWidth: cardWidth, wordCap: HEADER.wordCap * treatment.textScale, measureText, style }));
  const stackTop = padding * 2 + Math.max(...headers.map(block => block.height));

  const column = new Map(nodes.map(node => [node.id, lanes.findIndex(lane => lane.name === node.lane)]));
  const rowOf = new Map(nodes.map(node => [node.id, node.row]));
  const pills = new Map(edges.filter(edge => edge.label).map(edge => [edge, measurePill(edge.label, { measureText })]));
  const widestPill = Math.max(0, ...[...pills.values()].map(pill => pill.width));
  const panelWidth = nodeWidth + padding * 2;
  const labelSpan = widestPill + 2 * (LABEL_GAP + LINK.stub + LINK.clearance);
  const panelGap = Math.max(LINK.panelGap, Math.ceil(labelSpan - shadow - padding * 2));
  const rowGap = Math.max(LINK.rowGap, treatment.gap * 3);
  const rowCount = Math.max(...nodes.map(node => node.row)) + 1;

  const panelLeft = lanes.map((_, at) => at * (panelWidth + panelGap));
  const place = new Map(nodes.map(node => [node.id, { x: panelLeft[column.get(node.id)] + padding, y: stackTop + node.row * (nodeHeight + rowGap) }]));
  const height = stackTop + rowCount * nodeHeight + (rowCount - 1) * rowGap + padding;
  const panels = panelLeft.map(x => ({ x, y: 0, width: panelWidth, height }));

  const laneLink = ({ from, to }) => {
    const x = place.get(from).x + cardWidth / 2;
    const down = rowOf.get(to) > rowOf.get(from);
    const [start, end] = down
      ? [place.get(from).y + cardHeight + LINK.clearance, place.get(to).y - LINK.clearance]
      : [place.get(from).y - LINK.clearance, place.get(to).y + cardHeight + LINK.clearance];
    return { routes: [[[x, start], [x, end]]] };
  };
  const rowLink = (edge) => {
    const rightward = column.get(edge.to) > column.get(edge.from);
    const [source, target] = [place.get(edge.from), place.get(edge.to)];
    const y = Math.round(source.y + cardHeight / 2);
    const start = rightward ? source.x + cardWidth + LINK.clearance : source.x - LINK.clearance;
    const end = rightward ? target.x - LINK.clearance : target.x + cardWidth + LINK.clearance;
    const route = [[start, y], [end, y]];
    const pill = pills.get(edge);
    if (!pill) return { routes: [route] };
    const middle = Math.round((start + end) / 2);
    return labelledLink(route, { x: middle, y }, pill);
  };
  const links = edges.map(edge => (column.get(edge.from) === column.get(edge.to) ? laneLink(edge) : rowLink(edge)));
  return { width: panels.at(-1).x + panelWidth, height, nodeWidth, nodeHeight, blocks, headers, panels, place, column, links, treatment };
}

export { PanelColumnsBody as LanesBody };
