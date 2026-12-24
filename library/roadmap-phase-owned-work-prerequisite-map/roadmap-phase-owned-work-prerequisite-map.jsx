import React from "react";
import { englishLabels, Connector, Marker, StyleCard, Surface, TextLines, TYPE_SCALE, cardShadowReach, evenCeil, itemColors, layoutColumns, markerExtent, measureLines, styleGeometry, styleText, useTheme, wrapLines } from "svgdiagram-ai/kit";

// Each phase column holds its own work cards; supplied prerequisites route between cards in adjacent columns.
const PHASE = Object.freeze({ inner: 142, keyGap: 5, ownerGap: 8, headingGap: 18, layerGap: 48, edgeNode: 14, link: 16, minimumHeight: 90, marker: "sm", wordCap: 340 });

export async function layoutPhaseWork({ groups, nodes, edges }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), style = styleText(options), shadow = cardShadowReach(options);
  const { padding, textScale } = treatment;
  const inner = PHASE.inner * textScale, wordCap = PHASE.wordCap * textScale;
  const phases = groups.map(group => {
    const count = nodes.filter(node => node.group === group.id).length;
    return { ...group, heading: wrapLines(group.name, { maxWidth: inner, wordCap, style: style.title, measureText }), count: measureLines([localize(count === 1 ? "{0} work record" : "{0} work records", [count])], { style: TYPE_SCALE.small, measureText }) };
  });
  const entries = nodes.map(node => ({ ...node, key: measureLines([node.id], { style: TYPE_SCALE.smallStrong, measureText }), titleBlock: wrapLines(node.title, { maxWidth: inner, wordCap, style: TYPE_SCALE.bodyStrong, measureText }), ownerBlock: wrapLines(localize("Owner: {0}", [node.owner]), { maxWidth: inner, wordCap, style: TYPE_SCALE.small, measureText }) }));
  entries.forEach(entry => { entry.contentHeight = entry.key.height + PHASE.keyGap + entry.titleBlock.height + PHASE.ownerGap + entry.ownerBlock.height; });
  const cardWidth = evenCeil(Math.max(inner, ...phases.flatMap(phase => [phase.heading.width, phase.count.width]), ...entries.flatMap(entry => [entry.key.width, entry.titleBlock.width, entry.ownerBlock.width])) + padding * 2);
  const cardHeight = evenCeil(Math.max(PHASE.minimumHeight, ...entries.map(entry => entry.contentHeight + padding * 2)));
  const width = cardWidth + shadow, height = cardHeight + shadow;
  const columns = phases.map(phase => {
    const members = entries.filter(entry => entry.group === phase.id);
    return members.length ? members.map(entry => ({ id: `work:${entry.id}`, width, height })) : [{ id: `phase:${phase.id}:empty-frame`, width, height }];
  });
  const orderedEdges = [...edges].sort((a, b) => nodes.findIndex(node => node.id === a.from) - nodes.findIndex(node => node.id === b.from) || nodes.findIndex(node => node.id === a.to) - nodes.findIndex(node => node.id === b.to));
  const frame = padding;
  const graph = await layoutColumns({ columns, links: orderedEdges.map(edge => ({ from: `work:${edge.from}`, to: `work:${edge.to}` })), spacing: { node: treatment.gap * 2, layer: PHASE.layerGap + frame * 2, edgeNode: PHASE.edgeNode, link: PHASE.link } });
  const headingHeight = Math.max(...phases.map(phase => phase.heading.height + PHASE.keyGap + phase.count.height));
  const graphY = padding + headingHeight + PHASE.headingGap;
  phases.forEach((phase, index) => { phase.x = graph.nodes.get(columns[index][0].id).x; });
  entries.forEach(entry => { const position = graph.nodes.get(`work:${entry.id}`); entry.x = position.x + frame; entry.y = position.y + graphY; entry.contentY = entry.y + (cardHeight - entry.contentHeight) / 2; });
  const extent = markerExtent(PHASE.marker);
  const links = graph.links.map((route, index) => {
    const points = route.map(([x, y]) => [x + frame, y + graphY]);
    const origin = points[0];
    const dx = Math.sign(points[1][0] - origin[0]), dy = Math.sign(points[1][1] - origin[1]);
    points[0] = [origin[0] + dx * extent, origin[1] + dy * extent];
    return { ...orderedEdges[index], points, origin };
  });
  const panelWidth = width + frame * 2;
  return { width: graph.width + frame * 2, height: graphY + graph.height + padding, phases, entries, panelWidth, cardWidth, cardHeight, shadow, headingHeight, graphY, links, treatment, frame };
}

export function PhaseWorkBody({ layout, options }) {
  const theme = useTheme(), accent = options.accent || theme.colors.accent;
  const colors = itemColors(layout.phases.length, { ...options, accent, palette: options.palette || theme.colors.palette });
  const { treatment, frame } = layout, { padding } = treatment;
  return <g>
    {layout.phases.map(phase => <g key={phase.id} data-phase-id={phase.id}>
      <Surface x={phase.x} y={0} width={layout.panelWidth} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
      <TextLines textLines={phase.heading} x={phase.x + frame + padding} y={padding} />
      <TextLines textLines={phase.count} x={phase.x + frame + padding} y={padding + phase.heading.height + PHASE.keyGap} textColor={theme.colors.muted} />
      <Connector x1={phase.x + frame + padding} y1={layout.graphY - PHASE.headingGap / 2} x2={phase.x + layout.panelWidth - frame - padding} y2={layout.graphY - PHASE.headingGap / 2} lineWidth={1} />
    </g>)}
    {layout.links.map((link, index) => <g key={index} data-prerequisite-from={link.from} data-prerequisite-to={link.to}>
      <Connector route="orthogonal" points={link.points} head headStyle="open" lineWidth={treatment.lineWidth} dash={treatment.dash} />
      <Marker x={link.origin[0]} y={link.origin[1]} size={PHASE.marker} color={accent} />
    </g>)}
    {layout.entries.map(entry => {
      const color = colors[layout.phases.findIndex(phase => phase.id === entry.group)];
      return <g key={entry.id} data-work-id={entry.id} data-work-phase={entry.group}>
        <StyleCard x={entry.x} y={entry.y} width={layout.cardWidth + layout.shadow} height={layout.cardHeight + layout.shadow} color={color} treatment={treatment}>
          <WorkText entry={entry} x={entry.x + padding} />
        </StyleCard>
      </g>;
    })}
  </g>;
}

// Reads the card's own theme, so the key and owner keep their contrast on a solid card.
function WorkText({ entry, x }) {
  const theme = useTheme();
  const titleY = entry.contentY + entry.key.height + PHASE.keyGap;
  return <g>
    <TextLines textLines={entry.key} x={x} y={entry.contentY} textColor={theme.colors.muted} />
    <TextLines textLines={entry.titleBlock} x={x} y={titleY} />
    <TextLines textLines={entry.ownerBlock} x={x} y={titleY + entry.titleBlock.height + PHASE.ownerGap} textColor={theme.colors.muted} />
  </g>;
}
