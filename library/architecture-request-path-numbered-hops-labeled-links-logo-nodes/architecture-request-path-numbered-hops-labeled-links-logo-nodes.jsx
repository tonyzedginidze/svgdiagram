import React from "react";
import {
  Badge, LABEL_GAP, StyleLink, StyleNodeCard, cardShadowReach, evenCeil, itemColors, labelledLink, measureBadgeLabel, measureNodeCards, measurePill,
  styleGeometry, useTheme,
} from "svgdiagram-ai/kit";

const NODE_TEXT = Object.freeze({ minWidth: 96, maxWidth: 144, wordCap: 400 });
// perRow: the most hops in one row. gap: the least space between two cards in a row, and rowGap between two rows; clearance:
// between a link's end and its card; pillRun: the line that stays visible on each side of a pill.
const PATH = Object.freeze({ perRow: 4, gap: 56, rowGap: 44, clearance: 8, pillRun: 18 });
// The number badge straddles its card's top-left corner by overhang, which the body reserves on its top and left.
const NUMBER = Object.freeze({ size: "sm", overhang: 10 });

const hopsPerRow = (count) => Math.ceil(count / Math.ceil(count / PATH.perRow));

const toward = (from, to) => Math.sign(to - from);

// Lays out hops in rows that snake: the first row runs left to right, the next right to left from the column the last row
// ended in, so the hop below a row's last card is the next one and its link drops straight down. Rows hold hopsPerRow hops
// except the last, which holds the rest. A link with a via carries a pill centered on it, and the gap between cards (or
// rows) grows to leave line on both sides of the widest one.
export function layoutRequestPath(hops, measureText, options) {
  const treatment = styleGeometry(options);
  const shadow = cardShadowReach(options);
  const nodes = hops.map((hop, at) => ({ ...hop, id: String(at) }));
  const { blocks, width: nodeWidth, height: nodeHeight } = measureNodeCards(nodes, { measureText, options, text: NODE_TEXT });
  const cardWidth = nodeWidth - shadow, cardHeight = nodeHeight - shadow;
  const columns = hopsPerRow(hops.length);
  const pills = hops.map(hop => hop.via === undefined ? undefined : measurePill(hop.via, { measureText }));
  const widestPill = Math.max(0, ...pills.filter(Boolean).map(pill => pill.width));
  const gap = Math.max(PATH.gap, widestPill + (LABEL_GAP + PATH.pillRun + PATH.clearance) * 2);
  const dropPill = pills[columns];
  const rowGap = dropPill ? Math.max(PATH.rowGap, dropPill.height + (LABEL_GAP + PATH.pillRun + PATH.clearance) * 2) : PATH.rowGap;
  const rows = Math.ceil(hops.length / columns);

  const places = nodes.map((_, at) => {
    const row = Math.floor(at / columns);
    const column = row % 2 ? columns - 1 - at % columns : at % columns;
    return { row, column, x: NUMBER.overhang + column * (cardWidth + gap), y: NUMBER.overhang + row * (cardHeight + rowGap) };
  });
  const links = places.slice(1).map((to, at) => {
    const from = places[at];
    const pill = pills[at + 1];
    let route;
    if (to.row === from.row) {
      const sign = toward(from.x, to.x);
      const y = from.y + cardHeight / 2;
      route = [[from.x + (sign > 0 ? cardWidth : 0) + sign * PATH.clearance, y], [to.x + (sign > 0 ? 0 : cardWidth) - sign * PATH.clearance, y]];
    } else {
      const x = from.x + cardWidth / 2;
      route = [[x, from.y + cardHeight + PATH.clearance], [x, to.y - PATH.clearance]];
    }
    return pill ? labelledLink(route, { x: (route[0][0] + route[1][0]) / 2, y: (route[0][1] + route[1][1]) / 2 }, pill) : { routes: [route] };
  });
  const numbers = hops.map((_, at) => measureBadgeLabel(String(at + 1), { size: NUMBER.size, measureText }));
  return {
    treatment, blocks, nodeWidth, nodeHeight, places, links, numbers,
    width: evenCeil(NUMBER.overhang + (columns - 1) * (cardWidth + gap) + nodeWidth),
    height: evenCeil(NUMBER.overhang + (rows - 1) * (cardHeight + rowGap) + nodeHeight),
  };
}

export function RequestPathBody({ hops, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(hops.length, { ...options, accent: options.accent ?? theme.colors.accent, palette: options.palette || theme.colors.palette });
  const { treatment } = layout;
  return <g>
    {layout.links.map((link, at) => <StyleLink key={at} {...link} treatment={treatment} />)}
    {hops.map((hop, at) => <g key={at}>
      <StyleNodeCard icon={hop.icon} titleBlock={layout.blocks.get(String(at))} {...layout.places[at]} width={layout.nodeWidth} height={layout.nodeHeight} color={colors[at]} treatment={treatment} />
      <Badge label={layout.numbers[at]} size={NUMBER.size} x={layout.places[at].x - NUMBER.overhang} y={layout.places[at].y - NUMBER.overhang} color={colors[at]} variant="solid" />
    </g>)}
  </g>;
}
