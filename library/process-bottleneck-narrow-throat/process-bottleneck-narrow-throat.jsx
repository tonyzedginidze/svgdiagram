import React from 'react';
import { englishLabels, wrapTitleBlock, TitleBlock, styleText, styleGeometry, cardShadowReach, StyleShape, Connector, useTheme } from 'svgdiagram-ai/kit';

export function layoutBottleneck(parameters, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), { padding, gap } = treatment;
  const blocks = parameters.stages.map(entry => wrapTitleBlock({ title: entry.label, description: entry.description }, { maxWidth: 188 * treatment.textScale, wordCap: 480, measureText, style: styleText(options) }));
  const pitch = Math.max(...blocks.map(block => block.width)) + gap * 2;
  const top = padding + blocks[1].height + gap + 28, centerY = top + 57;
  const width = padding * 2 + pitch * 3, centers = blocks.map((_, i) => padding + pitch * (i + 0.5));
  const labelY = top + 114 + gap;
  const note = wrapTitleBlock({ title: localize("Schematic widths") }, { maxWidth: 260, measureText, style: { title: styleText(options).description } });
  return { note, treatment, blocks, pitch, centers, top, centerY, labelY, width,
    height: labelY + Math.max(blocks[0].height, blocks[2].height) + padding + cardShadowReach(options) };
}
function BottleneckBody({ layout: l }) {
  const theme = useTheme(), { padding, gap, centered } = l.treatment, a = padding + l.pitch, b = padding + l.pitch * 2;
  const points = [[padding, l.top], [a - 28, l.top], [a + 24, l.centerY - 14], [b - 24, l.centerY - 14], [b + 28, l.top],
    [l.width - padding, l.top], [l.width - padding, l.top + 114], [b + 28, l.top + 114], [b - 24, l.centerY + 14], [a + 24, l.centerY + 14], [a - 28, l.top + 114], [padding, l.top + 114]];
  return <g><StyleShape points={points} color={theme.colors.accent} treatment={l.treatment}>
      <Connector x1={padding + 16} y1={l.centerY} x2={l.width - padding - 16} y2={l.centerY} head />
    </StyleShape>
    <Connector x1={l.centers[1]} y1={l.top - gap - 8} x2={l.centers[1]} y2={l.centerY - 20} head />
    {l.blocks.map((block, i) => <TitleBlock key={i} titleBlock={block} x={centered ? l.centers[i] : l.centers[i] - block.width / 2} y={i === 1 ? padding : l.labelY} anchor={centered ? 'middle' : 'start'} />)}
  </g>;
}
export function renderBody(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutBottleneck(parameters, measureText, options, localize);
  return { body: <g><BottleneckBody layout={layout} /><TitleBlock titleBlock={layout.note} x={layout.width / 2} y={layout.height + layout.treatment.gap} anchor="middle" /></g>, width: layout.width, height: layout.height + layout.treatment.gap + layout.note.height + layout.treatment.padding };
}
