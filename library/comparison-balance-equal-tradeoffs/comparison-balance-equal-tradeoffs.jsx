import React from 'react';
import { englishLabels, wrapTitleBlock, TitleBlock, styleText, styleGeometry, cardShadowReach, StyleCard, StyleShape, Connector, itemColors, useTheme } from 'svgdiagram-ai/kit';

const PAN_HALF_WIDTH = 62;

export function layoutBalance(parameters, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), { padding, gap } = treatment, shadow = cardShadowReach(options);
  const blocks = [parameters.left, parameters.right].map(entry => wrapTitleBlock({ title: entry.label, description: entry.description }, { maxWidth: 202 * treatment.textScale, wordCap: 480, measureText, style: styleText(options) }));
  const cardWidth = Math.max(PAN_HALF_WIDTH * 2, Math.max(...blocks.map(block => block.width)) + padding * 2) + shadow;
  const cardHeight = Math.max(...blocks.map(block => block.height)) + padding * 2 + shadow;
  const width = Math.max(680, 2 * cardWidth + 6 * gap + padding * 2), cx = width / 2;
  const beamY = padding + cardHeight + gap * 2;
  const centers = [padding + cardWidth / 2, width - padding - cardWidth / 2];
  const panY = beamY + 100, baseY = panY + 66;
  const note = wrapTitleBlock({ title: localize("Illustrative balance") }, { maxWidth: 260, measureText, style: { title: styleText(options).description } });
  return { note, treatment, blocks, cardWidth, cardHeight, centers, beamY, panY, baseY, cx, width, height: baseY + padding + shadow, shadow };
}
function BalanceBody({ layout: l }) {
  const theme = useTheme(), colors = itemColors(2, { accent: theme.colors.accent, ...l.treatment.options, palette: l.treatment.options.palette || theme.colors.palette });
  const { padding, centered } = l.treatment;
  return <g>
    <Connector x1={l.centers[0]} y1={l.beamY} x2={l.centers[1]} y2={l.beamY} lineWidth={3} />
    <StyleShape points={[[l.cx, l.beamY + 12], [l.cx - 30, l.baseY], [l.cx + 30, l.baseY]]} color={theme.colors.accent} treatment={l.treatment} />
    <circle cx={l.cx} cy={l.beamY} r={7} fill={theme.colors.accent} />
    {l.centers.map((x, i) => <g key={i}>
      <Connector x1={x} y1={l.beamY} x2={x - 52} y2={l.panY} />
      <Connector x1={x} y1={l.beamY} x2={x + 52} y2={l.panY} />
      <StyleShape points={[[x - PAN_HALF_WIDTH, l.panY], [x + PAN_HALF_WIDTH, l.panY], [x + 38, l.panY + 30], [x - 38, l.panY + 30]]} color={colors[i]} treatment={l.treatment} />
      <StyleCard x={x - l.cardWidth / 2} y={padding} width={l.cardWidth} height={l.cardHeight} color={colors[i]} treatment={l.treatment}>
        <TitleBlock titleBlock={l.blocks[i]} x={centered ? x - l.shadow / 2 : x - l.cardWidth / 2 + padding} y={padding * 2} anchor={centered ? 'middle' : 'start'} />
      </StyleCard>
    </g>)}
  </g>;
}
export function renderBody(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBalance(parameters, measureText, options, localize);
  return { body: <g><BalanceBody layout={layout} /><TitleBlock titleBlock={layout.note} x={layout.width / 2} y={layout.height + layout.treatment.gap} anchor="middle" /></g>, width: layout.width, height: layout.height + layout.treatment.gap + layout.note.height + layout.treatment.padding };
}
