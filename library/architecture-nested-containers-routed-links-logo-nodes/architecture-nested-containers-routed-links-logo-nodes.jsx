import React from "react";
import {
  LABEL_GAP, StyleLink, Surface, StyleNodeCard, TitleBlock, itemColors, labelledLink, layoutGraph, measureNodeCards, measurePill, mixHex,
  cardShadowReach, styleGeometry, styleText, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

export const MAX_LEVELS = 3;

const NODE_TEXT = Object.freeze({ minWidth: 96, maxWidth: 144, wordCap: 400 });
const HEADER = Object.freeze({ wordCap: 420 });
// pitch: between parallel links; clearance: between a link's end and its card; gap: the least space between two columns of boxes.
const LINK = Object.freeze({ gap: 48, pitch: 18, clearance: 8 });
// How far toward the theme's surface each level below the first is mixed from its rule role: the first level is the
// theme's soft fill, and each box below it is painted apart from the one around it.
const NESTED_FILL = Object.freeze([0.7, 0.5]);
// The longest jog the engine's fractional coordinates leave after rounding, which is straightened away.
const JOG = 2;

// The level of every group, 1 for a root, from its parent links; throws a TypeError naming the repair for a parent that
// does not exist, a cycle, or nesting deeper than MAX_LEVELS.
export function groupLevels(groups) {
  const parents = new Map(groups.map(group => [group.id, group.parent]));
  const levels = new Map();
  for (const { id } of groups) {
    const path = [];
    for (let at = id; at !== undefined; at = parents.get(at)) {
      if (!parents.has(at)) throw new TypeError(`Group ${path.at(-1)} names parent ${at}, which is not a group id`);
      if (path.includes(at)) throw new TypeError(`Groups ${path.join(" > ")} > ${at} contain each other in a cycle; every parent chain must end at a group without a parent`);
      path.push(at);
    }
    if (path.length > MAX_LEVELS) throw new TypeError(`Group ${id} sits ${path.length} levels deep; nest groups at most ${MAX_LEVELS} levels`);
    levels.set(id, path.length);
  }
  return levels;
}

const graphId = (kind, id) => `${kind} ${id}`;
const round = (point) => point.map(Math.round);

// Removes the jog of a pixel or two that rounding leaves where two runs the engine drew level meet, and the points
// that leaves in a straight line.
function straighten(points) {
  const flat = points.map(point => [...point]);
  flat.slice(0, -1).forEach((start, at) => {
    const end = flat[at + 1], axis = start[0] === end[0] ? 1 : 0;
    if (start[axis] !== end[axis] && Math.abs(start[axis] - end[axis]) <= JOG) {
      end[axis] = start[axis];
      if (flat[at + 2]) flat[at + 2][axis] = start[axis];
    }
  });
  return flat.filter((point, at) => at === 0 || at === flat.length - 1 || !(
    (point[0] === flat[at - 1][0] && point[0] === flat[at + 1][0]) || (point[1] === flat[at - 1][1] && point[1] === flat[at + 1][1])
  ));
}

// Moves one end of a route along its run, away from its card, so the line and its arrowhead stand clear of it.
const clearEnd = ([x, y], [nextX, nextY]) => [x + Math.sign(nextX - x) * LINK.clearance, y + Math.sign(nextY - y) * LINK.clearance];
function clearOfCards(points) {
  return [clearEnd(points[0], points[1]), ...points.slice(1, -1), clearEnd(points.at(-1), points.at(-2))];
}

// Lays out groups as boxes drawn around what they hold, nested to their parents, with their cards and the links between
// cards routed around the boxes, a link's label sitting on a horizontal run of its line.
// groups: { id, name, description?, parent? }; nodes: { id, label, description?, icon, group } (group is a group id);
// edges: { from, to, label? }. Every box holds a header with its name and description above its contents.
export async function layoutNested({ groups, nodes, edges }, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options);
  const shadow = cardShadowReach(options), padding = treatment.padding;
  const { blocks, width: nodeWidth, height: nodeHeight } = measureNodeCards(nodes, { measureText, options, text: NODE_TEXT });
  const cardWidth = nodeWidth - shadow, cardHeight = nodeHeight - shadow;
  const headers = new Map(groups.map(group => [group.id, wrapTitleBlock({ title: group.name, description: group.description }, { maxWidth: cardWidth, wordCap: HEADER.wordCap * treatment.textScale, measureText, style })]));
  const pills = new Map(edges.filter(edge => edge.label).map(edge => [edge, measurePill(edge.label, { measureText })]));
  const placed = await layoutGraph({
    nodes: nodes.map(node => ({ id: graphId("node", node.id), width: cardWidth, height: cardHeight, container: graphId("group", node.group) })),
    containers: groups.map(group => ({
      id: graphId("group", group.id),
      ...(group.parent !== undefined && { container: graphId("group", group.parent) }),
      padding: { top: padding * 2 + headers.get(group.id).height, right: padding + shadow, bottom: padding + shadow, left: padding },
    })),
    edges: edges.map(edge => ({
      from: graphId("node", edge.from),
      to: graphId("node", edge.to),
      ...(pills.has(edge) && { label: { text: edge.label, width: pills.get(edge).width, height: pills.get(edge).height } }),
    })),
    spacing: { node: Math.max(40, treatment.gap * 3), layer: shadow + LINK.gap, edgeNode: padding + shadow + LABEL_GAP * 2, link: LINK.pitch },
  });
  const cardAt = new Map(nodes.map(node => [node.id, { x: Math.round(placed.nodes.get(graphId("node", node.id)).x), y: Math.round(placed.nodes.get(graphId("node", node.id)).y) }]));
  const boxes = new Map(groups.map(group => {
    const { x, y, width, height } = placed.containers.get(graphId("group", group.id));
    return [group.id, { x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) }];
  }));
  const links = edges.map((edge, at) => {
    const route = clearOfCards(straighten(placed.edges[at].points.map(round)));
    const pill = pills.get(edge);
    if (!pill) return { routes: [route] };
    const { x, y } = placed.edges[at].label;
    const center = { x: Math.round(x + pill.width / 2), y: Math.round(y + pill.height / 2) };
    return labelledLink(route, center, pill);
  });
  return { width: Math.round(placed.width), height: Math.round(placed.height), nodeWidth, nodeHeight, blocks, headers, boxes, cardAt, links, levels: groupLevels(groups), treatment };
}

// Draws a layout from layoutNested: the boxes from the outermost in, each level painted apart from the one around it,
// then the links with their labels, and the cards on top, each card in the color of its outermost group.
export function NestedBody({ groups, nodes, layout, options }) {
  const theme = useTheme();
  const { boxes, headers, levels, treatment } = layout;
  const roots = groups.filter(group => group.parent === undefined);
  const rootOf = (id) => { const group = groups.find(candidate => candidate.id === id); return group.parent === undefined ? group : rootOf(group.parent); };
  const colors = itemColors(roots.length, { ...options, palette: options.palette || theme.colors.palette });
  const fill = (level) => (level === 1 ? theme.colors.soft : mixHex(theme.colors.rule, theme.colors.surface, NESTED_FILL[level - 2]));
  return <g>
    {[...groups].sort((first, second) => levels.get(first.id) - levels.get(second.id)).map(group => <g key={group.id}>
      <Surface {...boxes.get(group.id)} fill={fill(levels.get(group.id))} border={theme.colors.edge} borderWidth={1} finish="flat" lift={false} />
      <TitleBlock titleBlock={headers.get(group.id)} x={boxes.get(group.id).x + treatment.padding} y={boxes.get(group.id).y + treatment.padding} />
    </g>)}
    {layout.links.map((link, at) => <StyleLink key={at} {...link} treatment={treatment} />)}
    {nodes.map(node => <StyleNodeCard key={node.id} icon={node.icon} titleBlock={layout.blocks.get(node.id)} {...layout.cardAt.get(node.id)} width={layout.nodeWidth} height={layout.nodeHeight} color={colors[roots.indexOf(rootOf(node.group))]} treatment={treatment} />)}
  </g>;
}
