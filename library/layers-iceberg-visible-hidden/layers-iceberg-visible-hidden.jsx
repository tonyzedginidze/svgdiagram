import React from 'react';
import { wrapTitleBlock, TitleBlock, styleText, styleGeometry, cardShadowReach, StyleShape, Surface, Connector, itemColors, useTheme } from 'svgdiagram-ai/kit';

export function layoutIceberg(parameters, measureText, options, label) {
  const treatment = styleGeometry(options), { padding, gap, textScale } = treatment;
  const blocks = parameters.layers.map(entry => wrapTitleBlock({ title: entry.label, description: entry.description }, { maxWidth: 222 * textScale, wordCap: 480, measureText, style: styleText(options) }));
  const labelWidth = Math.max(...blocks.map(block => block.width));
  const pitch = Math.max(80 * textScale, ...blocks.map(block => block.height + gap));
  const iceWidth = 220 * textScale, cx = padding + labelWidth + gap * 2 + iceWidth / 2;
  const waterY = padding + pitch + gap, hiddenHeight = (blocks.length - 1) * pitch;
  const note = wrapTitleBlock({ title: label('Schematic areas') }, { maxWidth: 260, measureText, style: { title: styleText(options).description } });
  return { note, treatment, blocks, labelWidth, pitch, iceWidth, cx, waterY, hiddenHeight,
    width: (padding + labelWidth + gap * 2) * 2 + iceWidth,
    height: waterY + hiddenHeight + padding + cardShadowReach(options) };
}
function IcebergBody({ layout: l }) {
  const theme = useTheme(), { padding, gap, centered } = l.treatment;
  const colors = itemColors(l.blocks.length, { accent: theme.colors.accent, ...l.treatment.options, palette: l.treatment.options.palette || theme.colors.palette });
  return <g>
    <Surface x={padding / 2} y={l.waterY - 4} width={l.width - padding} height={l.height - l.waterY - padding / 2} fill={theme.colors.soft} border={false} />
    <StyleShape points={[[l.cx, padding], [l.cx - l.iceWidth * 0.3, l.waterY - 10], [l.cx + l.iceWidth * 0.3, l.waterY - 10]]} color={colors[0]} treatment={l.treatment} />
    <Connector x1={padding} y1={l.waterY} x2={l.width - padding} y2={l.waterY} dash="dashed" />
    {l.blocks.map((block, i) => {
      const y = i ? l.waterY + (i - 0.5) * l.pitch : padding + l.pitch / 2;
      const right = i % 2 === 0, labelLeft = right ? l.width - padding - l.labelWidth : padding;
      const startWidth = i ? l.iceWidth / 2 * (1 - (i - 1) / (l.blocks.length - 1)) : l.iceWidth * 0.18;
      const endWidth = i ? l.iceWidth / 2 * (1 - i / (l.blocks.length - 1)) : 0;
      const edge = i ? (startWidth + endWidth) / 2 : startWidth;
      const sign = right ? 1 : -1;
      return <g key={i}>
        {i > 0 && <StyleShape points={[[l.cx - startWidth, l.waterY + (i - 1) * l.pitch + 6], [l.cx + startWidth, l.waterY + (i - 1) * l.pitch + 6],
          [l.cx + endWidth, l.waterY + i * l.pitch - 4], ...(endWidth ? [[l.cx - endWidth, l.waterY + i * l.pitch - 4]] : [])]} color={colors[i]} treatment={l.treatment} />}
        <Connector x1={l.cx + sign * (edge + gap / 2)} y1={y} x2={right ? labelLeft - gap / 2 : labelLeft + l.labelWidth + gap / 2} y2={y} />
        <TitleBlock titleBlock={block} x={centered ? labelLeft + l.labelWidth / 2 : labelLeft} y={y - block.height / 2} anchor={centered ? 'middle' : 'start'} />
      </g>;
    })}
  </g>;
}
export function renderBody(parameters, { measureText, options, label }) {
  const layout = layoutIceberg(parameters, measureText, options, label);
  return { body: <g><IcebergBody layout={layout} /><TitleBlock titleBlock={layout.note} x={layout.width / 2} y={layout.height + layout.treatment.gap} anchor="middle" /></g>, width: layout.width, height: layout.height + layout.treatment.gap + layout.note.height + layout.treatment.padding };
}
