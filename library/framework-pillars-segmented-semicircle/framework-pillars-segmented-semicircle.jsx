import React from 'react';
import { englishLabels, wrapTitleBlock, TitleBlock, styleText, styleGeometry, cardShadowReach, StyleCard, Connector, sectorPath, pointOnCircle, placeRadialLabel, radialBounds, anyBoxesOverlap, itemColors, styleShapeFills, useTheme } from 'svgdiagram-ai/kit';

export function layoutPillars(parameters, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), { padding, gap, textScale } = treatment;
  const blocks = parameters.pillars.map(entry => wrapTitleBlock({ title: entry.label, description: entry.description }, { maxWidth: 174 * textScale, wordCap: 480, measureText, style: styleText(options) }));
  const foundation = wrapTitleBlock({ title: parameters.foundation.label, description: parameters.foundation.description }, { maxWidth: 180 * textScale, wordCap: 480, measureText, style: styleText(options) });
  const cardWidth = foundation.width + padding * 2 + cardShadowReach(options), cardHeight = foundation.height + padding * 2 + cardShadowReach(options);
  const inner = Math.max(98 * textScale, Math.hypot(cardWidth / 2, cardHeight) + gap);
  let radius = inner + 80 * textScale, labels, ports;
  for (;;) {
    ports = blocks.map((_, i) => pointOnCircle({ cx: 0, cy: 0, radius: radius + gap, angle: 270 + (i + 0.5) * 180 / blocks.length }));
    labels = blocks.map((block, i) => placeRadialLabel({ x: ports[i][0], y: ports[i][1], angle: 270 + (i + 0.5) * 180 / blocks.length, offset: gap,
      width: block.width, height: block.height, discs: [{ x: 0, y: 0, radius }] }));
    if (!anyBoxesOverlap(labels, gap)) break;
    radius += gap;
  }
  const bounds = radialBounds(labels, [{ x: 0, y: 0, radius }]);
  const cx = padding - bounds.left, cy = padding - bounds.top;
  const note = wrapTitleBlock({ title: localize("Equal peer concepts") }, { maxWidth: 260, measureText, style: { title: styleText(options).description } });
  return { note, treatment, blocks, foundation, cardWidth, cardHeight, inner, radius, labels, ports, cx, cy,
    width: bounds.right - bounds.left + padding * 2 + cardShadowReach(options), height: cy + padding + cardShadowReach(options) };
}
function PillarsBody({ layout: l }) {
  const theme = useTheme(), colors = itemColors(l.blocks.length, { accent: theme.colors.accent, ...l.treatment.options, palette: l.treatment.options.palette || theme.colors.palette });
  const fills = styleShapeFills(colors, theme, l.treatment.options);
  return <g>
    {l.blocks.map((block, i) => <g key={i}>
      <path d={sectorPath({ cx: l.cx, cy: l.cy, inner: l.inner, outer: l.radius, start: 270 + i * 180 / l.blocks.length, end: 270 + (i + 1) * 180 / l.blocks.length })} fill={fills[i]} stroke={theme.colors.surface} strokeWidth={3} />
      <Connector x1={l.cx + l.ports[i][0] * l.radius / (l.radius + l.treatment.gap)} y1={l.cy + l.ports[i][1] * l.radius / (l.radius + l.treatment.gap)} x2={l.cx + l.ports[i][0]} y2={l.cy + l.ports[i][1]} />
      <TitleBlock titleBlock={block} x={l.cx + l.labels[i].textX} y={l.cy + l.labels[i].top} anchor={l.labels[i].anchor} />
    </g>)}
    <StyleCard x={l.cx - l.cardWidth / 2} y={l.cy - l.cardHeight} width={l.cardWidth} height={l.cardHeight} color={theme.colors.accent} treatment={l.treatment}>
      <TitleBlock titleBlock={l.foundation} x={l.treatment.centered ? l.cx : l.cx - l.cardWidth / 2 + l.treatment.padding} y={l.cy - l.cardHeight + l.treatment.padding} anchor={l.treatment.centered ? 'middle' : 'start'} />
    </StyleCard>
  </g>;
}
export function renderBody(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPillars(parameters, measureText, options, localize);
  return { body: <g><PillarsBody layout={layout} /><TitleBlock titleBlock={layout.note} x={layout.width / 2} y={layout.height + layout.treatment.gap} anchor="middle" /></g>, width: layout.width, height: layout.height + layout.treatment.gap + layout.note.height + layout.treatment.padding };
}
