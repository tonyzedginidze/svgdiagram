import React from 'react';
import { englishLabels, wrapTitleBlock, TitleBlock, styleText, styleGeometry, cardShadowReach, StyleShape, Connector, itemColors, useTheme } from 'svgdiagram-ai/kit';

export function layoutPrism(parameters, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), { padding, gap, textScale } = treatment, style = styleText(options);
  const input = wrapTitleBlock({ title: parameters.inputs[0] }, { maxWidth: 154 * textScale, wordCap: 480, measureText, style });
  const outputs = parameters.outputs.map(entry => wrapTitleBlock({ title: entry.label, description: entry.description }, { maxWidth: 182 * textScale, wordCap: 480, measureText, style }));
  const pitch = Math.max(84 * textScale, ...outputs.map(block => block.height + gap));
  const height = Math.max(270 * textScale, outputs.length * pitch) + padding * 2 + cardShadowReach(options), cy = height / 2;
  const prismX = padding + input.width + gap * 4, prismWidth = 150 * textScale;
  const labelX = prismX + prismWidth + gap * 4;
  const note = wrapTitleBlock({ title: localize("Conceptual decomposition") }, { maxWidth: 260, measureText, style: { title: styleText(options).description } });
  return { note, treatment, input, outputs, pitch, prismX, prismWidth, labelX, cy, radius: Math.max(105 * textScale, height / 2 - padding - 10),
    width: labelX + Math.max(...outputs.map(block => block.width)) + padding, height };
}
function PrismBody({ layout: l }) {
  const theme = useTheme(), { padding, gap } = l.treatment;
  const colors = itemColors(l.outputs.length, { accent: theme.colors.accent, ...l.treatment.options, palette: l.treatment.options.palette || theme.colors.palette });
  return <g>
    <StyleShape points={[[l.prismX, l.cy - l.radius], [l.prismX, l.cy + l.radius], [l.prismX + l.prismWidth, l.cy]]} color={theme.colors.accent} treatment={l.treatment} />
    <Connector x1={padding + l.input.width + gap} y1={l.cy} x2={l.prismX - 6} y2={l.cy} head color={theme.colors.accent} />
    <TitleBlock titleBlock={l.input} x={padding} y={l.cy - l.input.height / 2} />
    {l.outputs.map((block, i) => {
      const y = l.cy + (i - (l.outputs.length - 1) / 2) * l.pitch;
      return <g key={i}><Connector x1={l.prismX + l.prismWidth + 6} y1={l.cy} x2={l.labelX - gap} y2={y} head color={colors[i]} />
        <TitleBlock titleBlock={block} x={l.labelX} y={y - block.height / 2} />
      </g>;
    })}
  </g>;
}
export function renderBody(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPrism(parameters, measureText, options, localize);
  return { body: <g><PrismBody layout={layout} /><TitleBlock titleBlock={layout.note} x={layout.width / 2} y={layout.height + layout.treatment.gap} anchor="middle" /></g>, width: layout.width, height: layout.height + layout.treatment.gap + layout.note.height + layout.treatment.padding };
}
