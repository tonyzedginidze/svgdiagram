import React from "react";
import { CONNECTOR_HEAD } from "../primitives/connector.jsx";
import { measurePill } from "../primitives/pill.jsx";
import { Surface } from "../primitives/surface.jsx";
import { TitleBlock } from "../primitives/text-lines.jsx";
import { itemColors } from "../color/palette.js";
import { useTheme } from "../themes/theme-context.js";
import { layoutColumns } from "../layout/column-layout.js";
import { orderColumns } from "../layout/column-order.js";
import { wrapTitleBlock } from "../text/text-blocks.js";
import { cardShadowReach, styleGeometry, styleText } from "./design-styles.js";
import { LABEL_GAP, StyleLink, labelledLink } from "./style-link.jsx";
import { StyleNodeCard, measureNodeCards } from "./style-node-card.jsx";

// Component cards in panels side by side, left to right, joined by orthogonal links: the layout of every architecture
// design whose groups are columns (networks, subnets, accounts, trust zones). A panel is a group; an optional boundary
// wraps the groups it holds.

const NODE_TEXT = Object.freeze({ minWidth: 96, maxWidth: 144, wordCap: 400 });
const HEADER = Object.freeze({ boundaryWidth: 320, wordCap: 420 });
// gap: the least space between two panels; pitch: between parallel links; clearance: between a link's end and its card;
// margin: from a panel's edge to a link running beside it.
const LINK = Object.freeze({ gap: 72, pitch: 18, clearance: 8, margin: 16 });

const direction = (from, to) => Math.sign(to - from);

// Lays out groups in panels, the nodes of a group in the order that crosses links least, links between neighboring
// groups routed in the gaps, and a link between two nodes of one group stacked straight down from source to target.
// groups: { name, description?, outside? } in order; nodes: { id, label, description?, icon, group } (group is a group
// name); edges: { from, to, label? }; boundary: { name, description? } wraps every group not marked outside. A label sits
// on its link where it crosses the wall of the panel it enters, so only links between groups carry one.
// The boundary's sides need room in the gaps they stand in: on the left its padding, on the right its padding and any
// width its header needs beyond the groups. A link in the right-hand gap runs beside the group it leaves, so it moves
// with that gap's far side; in every other gap it stays with the near side.
export async function layoutPanelColumns({ boundary, groups, nodes, edges }, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options);
  const shadow = cardShadowReach(options);
  const padding = treatment.padding;
  const { blocks, width: nodeWidth, height: nodeHeight } = measureNodeCards(nodes, { measureText, options, text: NODE_TEXT });
  const cardWidth = nodeWidth - shadow, cardHeight = nodeHeight - shadow;
  // A place is named by text alone, wrapped to its cards' width so a header never wraps narrower than the cards below.
  const header = (item, maxWidth = cardWidth) => wrapTitleBlock({ title: item.name, description: item.description }, { maxWidth, wordCap: HEADER.wordCap * treatment.textScale, measureText, style });
  const headers = groups.map(group => header(group)), boundaryHeader = boundary ? header(boundary, HEADER.boundaryWidth) : undefined;
  const headerHeight = Math.max(...headers.map(block => block.height));
  const boundaryHeaderHeight = boundary ? boundaryHeader.height : 0;
  const panelTop = boundary ? padding * 2 + boundaryHeaderHeight : 0;
  const stackTop = panelTop + padding * 2 + headerHeight;

  const column = new Map(groups.flatMap((group, at) => nodes.filter(node => node.group === group.name).map(node => [node.id, at])));
  const members = groups.map((_, at) => nodes.filter(node => column.get(node.id) === at).map(node => node.id));
  const { columns } = orderColumns(members, edges.map(({ from, to }) => [from, to]), groups.map(group => `group ${group.name}`));
  const stacked = edges.filter(({ from, to }) => column.get(from) === column.get(to));
  const routed = edges.filter(edge => !stacked.includes(edge));
  if (stacked.some(edge => edge.label)) throw new RangeError("Only a link between two groups can carry a label");
  const pills = new Map(routed.filter(edge => edge.label).map(edge => [edge, measurePill(edge.label, { measureText })]));
  const widestPill = Math.max(0, ...[...pills.values()].map(pill => pill.width));
  const margin = Math.max(LINK.margin, Math.ceil(widestPill / 2) + LABEL_GAP * 2);
  // A label sits centered on the wall of the panel its link enters, so that panel stands its cards inside that wall by half
  // the widest pill, the line left either side of it, and the arrowhead; a side no label enters keeps the padding.
  const labelRoom = widestPill ? Math.max(padding, Math.ceil(widestPill / 2) + LABEL_GAP * 2 + LINK.clearance + CONNECTOR_HEAD.length) : padding;
  const enters = (at, from) => routed.some(edge => pills.has(edge) && column.get(edge.to) === at && column.get(edge.from) === from);
  const insets = columns.map((_, at) => ({ left: enters(at, at - 1) ? labelRoom : padding, right: enters(at, at + 1) ? labelRoom : padding }));
  const panelWidths = insets.map(({ left, right }) => nodeWidth + left + right);
  const placed = await layoutColumns({
    columns: columns.map(ids => ids.map(id => ({ id, width: cardWidth, height: cardHeight }))),
    links: routed,
    spacing: { node: Math.max(40, treatment.gap * 3), layer: padding * 2 + shadow + LINK.gap, edgeNode: padding + shadow + margin, link: LINK.pitch },
  });

  const inside = groups.map(group => !group.outside);
  const firstInside = inside.indexOf(true), lastInside = inside.lastIndexOf(true);
  const columnLeft = columns.map(ids => placed.nodes.get(ids[0]).x);
  // The room a panel's insets add beyond the padding the layout left for it moves everything after it.
  const accumulate = (extras) => columns.map((_, at) => extras.slice(0, at).reduce((sum, extra) => sum + extra, 0));
  const insetExtra = groups.slice(1).map((_, gap) => insets[gap].right + insets[gap + 1].left - padding * 2);
  const insetShift = accumulate(insetExtra);
  const panelLeft = (at, shifted) => columnLeft[at] + shifted[at] - insets[at].left;
  const boundaryDeficit = boundary ? Math.max(0, boundaryHeader.width + padding * 2 - (panelLeft(lastInside, insetShift) + panelWidths[lastInside] - panelLeft(firstInside, insetShift) + padding * 2)) : 0;
  const gapExtra = insetExtra.map((extra, gap) => {
    if (!boundary) return extra;
    if (gap === firstInside - 1) return extra + padding;
    return gap === lastInside ? extra + padding + boundaryDeficit : extra;
  });
  const shift = accumulate(gapExtra);
  const left = columnLeft.map((x, at) => x + shift[at]);
  const panelLefts = columns.map((_, at) => panelLeft(at, shift));
  const boundaryLeft = boundary ? panelLefts[firstInside] - padding : undefined;
  const boundaryRight = boundary ? panelLefts[lastInside] + panelWidths[lastInside] + padding + boundaryDeficit : undefined;
  const offset = -Math.min(...panelLefts, boundaryLeft ?? Infinity);
  const width = Math.max(panelLefts.at(-1) + panelWidths.at(-1), boundaryRight ?? 0) + offset;

  const top = new Map(columns.flat().map(id => [id, Math.round(stackTop + placed.nodes.get(id).y)]));
  const place = new Map(nodes.map(node => [node.id, { x: left[column.get(node.id)] + offset, y: top.get(node.id) }]));
  const panelBottom = Math.max(...top.values()) + nodeHeight + padding;
  const panelHeight = panelBottom - panelTop;
  const panels = groups.map((_, at) => ({ x: panelLefts[at] + offset, y: panelTop, width: panelWidths[at], height: panelHeight }));

  const stackedLink = ({ from, to }) => {
    const x = place.get(from).x + cardWidth / 2;
    return { routes: [[[x, place.get(from).y + cardHeight + LINK.clearance], [x, place.get(to).y - LINK.clearance]]] };
  };
  // A routed link keeps the shape the engine gave it, moved with the columns it joins and shortened so its ends stand
  // clear of their cards; its label, when it has one, sits where the link enters the wall of its target's panel.
  const routedLink = (edge, points) => {
    const { from, to } = edge;
    const gap = Math.min(column.get(from), column.get(to));
    const laneShift = boundary && gap === lastInside ? shift[gap + 1] : shift[gap];
    const moved = points.map(([x, y], at) => [
      Math.round(x + offset + (at === 0 ? shift[column.get(from)] : at === points.length - 1 ? shift[column.get(to)] : laneShift)),
      Math.round(stackTop + y),
    ]);
    moved[0][0] += LINK.clearance * direction(moved[0][0], moved[1][0]);
    moved.at(-1)[0] -= LINK.clearance * direction(moved.at(-2)[0], moved.at(-1)[0]);
    const pill = pills.get(edge);
    if (!pill) return { routes: [moved] };
    const panel = panels[column.get(to)];
    const wall = column.get(to) > column.get(from) ? panel.x : panel.x + panel.width;
    return labelledLink(moved, { x: wall, y: moved.at(-1)[1] }, pill);
  };
  const links = [...stacked.map(stackedLink), ...routed.map((edge, at) => routedLink(edge, placed.links[at]))];
  const height = boundary ? panelBottom + padding : panelBottom;
  return { width, height, nodeWidth, nodeHeight, blocks, headers, boundaryHeader,
    boundaryBox: boundary ? { x: boundaryLeft + offset, y: 0, width: boundaryRight - boundaryLeft, height } : undefined,
    panels, place, column, links, treatment };
}

// Draws a layout from layoutPanelColumns, or any layout of the same shape: the boundary, the panels with their headers,
// the links with their labels, and the cards on top, each card in its group's color. A panel may carry its own fill
// (the theme's soft role otherwise), a border color (none otherwise), and the color of its header's description (the
// theme's muted role otherwise).
export function PanelColumnsBody({ groups, nodes, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(groups.length, { ...options, palette: options.palette || theme.colors.palette });
  const { boundaryBox, boundaryHeader, panels, headers, treatment, column } = layout;
  return <g>
    {boundaryBox && <g>
      <Surface {...boundaryBox} fill={theme.colors.surface} border={theme.colors.rule} borderWidth={1} finish="flat" lift={false} />
      <TitleBlock titleBlock={boundaryHeader} x={boundaryBox.x + treatment.padding} y={treatment.padding} />
    </g>}
    {groups.map((group, at) => {
      const { fill = theme.colors.soft, border = false, muted = theme.colors.muted, ...box } = panels[at];
      return <g key={group.name}>
        <Surface {...box} fill={fill} border={border} {...(border && { borderWidth: 1 })} finish="flat" lift={false} />
        <TitleBlock titleBlock={headers[at]} x={box.x + treatment.padding} y={box.y + treatment.padding} mutedColor={muted} />
      </g>;
    })}
    {layout.links.map((link, at) => <StyleLink key={at} {...link} treatment={treatment} />)}
    {nodes.map(node => <StyleNodeCard key={node.id} icon={node.icon} titleBlock={layout.blocks.get(node.id)} {...layout.place.get(node.id)} width={layout.nodeWidth} height={layout.nodeHeight} color={colors[column.get(node.id)]} treatment={treatment} />)}
  </g>;
}
