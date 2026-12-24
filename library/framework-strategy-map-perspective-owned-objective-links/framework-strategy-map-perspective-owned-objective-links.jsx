import React from "react";
import { englishLabels, Connector, StyleCard, TextLines, TitleBlock, TYPE_SCALE, cardShadowReach, evenCeil, itemColors, layoutColumns, measureLines, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock } from "svgdiagram-ai/kit";

export const STRATEGY_PERSPECTIVES = Object.freeze([
  { kind: "learning-growth", label: "Learning and growth" },
  { kind: "internal-processes", label: "Internal processes" },
  { kind: "customer", label: "Customer" },
  { kind: "financial", label: "Financial" },
]);
// Perspective bands hold their objectives; upward links route through the gaps between bands.
const STRATEGY = Object.freeze({ titleInner: 220, roleInner: 136, keyGap: 8, roleGap: 18, nodeGap: 24, layerGap: 32, edgeNode: 12, link: 12, wordCap: 260 });
export async function layoutStrategyMap({ nodes, edges }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), style = styleText(options), { padding, gap, textScale } = treatment;
  const reach = cardShadowReach(options);
  const roles = STRATEGY_PERSPECTIVES.map(perspective => ({ ...perspective, heading: wrapLines(localize(perspective.label), { maxWidth: STRATEGY.roleInner, wordCap: STRATEGY.wordCap, style: TYPE_SCALE.smallStrong, measureText }), count: nodes.filter(node => node.kind === perspective.kind).length }));
  const entries = nodes.map(node => ({ ...node, key: measureLines([node.id], { style: TYPE_SCALE.smallStrong, measureText }), titleBlock: wrapTitleBlock({ title: node.title }, { maxWidth: STRATEGY.titleInner * textScale, wordCap: STRATEGY.wordCap * textScale, style, measureText }) }));
  const unknown = measureLines([localize("No objective supplied")], { style: TYPE_SCALE.small, measureText });
  const caption = measureLines([edges.length ? localize("Links: proposed influence hypotheses") : localize("No influence hypotheses supplied")], { style: TYPE_SCALE.small, measureText });
  const anchorWidth = evenCeil(Math.max(STRATEGY.titleInner * textScale + STRATEGY.keyGap + 16, unknown.width, ...entries.map(entry => entry.key.width + STRATEGY.keyGap + entry.titleBlock.width)) + padding * 2);
  const anchorHeight = evenCeil(Math.max(...entries.flatMap(entry => [entry.key.height, entry.titleBlock.height]), ...roles.map(role => role.heading.height), unknown.height) + padding * 2);
  const roleWidth = evenCeil(Math.max(STRATEGY.roleInner, ...roles.map(role => role.heading.width)));
  const columns = roles.map(role => {
    const members = entries.filter(entry => entry.kind === role.kind);
    return (members.length ? members.map(entry => `objective:${entry.id}`) : [`perspective:${role.kind}:empty-frame`]).map(id => ({ id, width: anchorHeight, height: anchorWidth }));
  });
  const orderedEdges = [...edges].sort((a, b) => nodes.findIndex(node => node.id === a.from) - nodes.findIndex(node => node.id === b.from) || nodes.findIndex(node => node.id === a.to) - nodes.findIndex(node => node.id === b.to));
  const graph = await layoutColumns({ columns, links: orderedEdges.map(edge => ({ from: `objective:${edge.from}`, to: `objective:${edge.to}` })), spacing: { node: STRATEGY.nodeGap + gap, layer: STRATEGY.layerGap + treatment.spacing * 6 + reach, edgeNode: STRATEGY.edgeNode, link: STRATEGY.link } });
  const plotX = padding + roleWidth + STRATEGY.roleGap;
  const width = evenCeil(Math.max(plotX + graph.height + padding, caption.width + padding * 2));
  const transpose = ([x, y]) => [plotX + y, padding + graph.width - x];
  roles.forEach((role, i) => {
    const position = graph.nodes.get(columns[i][0].id);
    role.y = padding + graph.width - position.x - anchorHeight;
    role.headingY = role.y + (anchorHeight - role.heading.height) / 2;
  });
  entries.forEach(entry => {
    const position = graph.nodes.get(`objective:${entry.id}`);
    entry.x = plotX + position.y;
    entry.y = padding + graph.width - position.x - anchorHeight;
    entry.keyY = entry.y + (anchorHeight - entry.key.height) / 2;
    entry.titleY = entry.y + (anchorHeight - entry.titleBlock.height) / 2;
  });
  const links = graph.links.map((route, i) => ({ ...orderedEdges[i], points: route.map(transpose) }));
  const captionY = padding + graph.width + reach + gap;
  return { bandWidth: width, width: width + reach, height: captionY + caption.height + padding, treatment, roles, entries, links, anchorWidth, anchorHeight, roleWidth, plotX, graphWidth: graph.width, graphHeight: graph.height, caption, captionY, unknown };
}
export function StrategyMapBody({ layout: l, options = {} }) {
  const theme = useTheme(), { treatment } = l, { padding } = treatment;
  const colors = itemColors(l.roles.length, { ...options, accent: options.accent ?? theme.colors.accent, palette: options.palette || theme.colors.palette });
  return <g>
    {l.roles.map((role, i) => <g key={role.kind} data-strategy-perspective={role.kind}>
      <StyleCard x={0} y={role.y} width={l.bandWidth} height={l.anchorHeight} color={colors[i]} treatment={treatment}>
        <TextLines textLines={role.heading} x={padding} y={role.headingY} />
        {!role.count && <TextLines textLines={l.unknown} x={l.plotX + padding} y={role.y + (l.anchorHeight - l.unknown.height) / 2} />}
        {l.entries.filter(entry => entry.kind === role.kind).map(entry => <g key={entry.id} data-objective-id={entry.id} data-objective-perspective={entry.kind}>
          <TextLines textLines={entry.key} x={entry.x + padding} y={entry.keyY} />
          <TitleBlock titleBlock={entry.titleBlock} x={entry.x + padding + entry.key.width + STRATEGY.keyGap} y={entry.titleY} />
        </g>)}
      </StyleCard>
    </g>)}
    {l.links.map(link => <g key={JSON.stringify([link.from, link.to])} data-proposed-influence-from={link.from} data-proposed-influence-to={link.to}>
      <Connector route="orthogonal" points={link.points} head headStyle="open" lineWidth={treatment.lineWidth} dash={treatment.dash} />
    </g>)}
    <TextLines textLines={l.caption} x={padding} y={l.captionY} textColor={theme.colors.muted} />
  </g>;
}
