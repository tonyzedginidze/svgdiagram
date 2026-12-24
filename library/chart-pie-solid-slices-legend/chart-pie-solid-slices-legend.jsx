import React from 'react';
import { englishLabels, wrapTitleBlock, TitleBlock, styleText, styleGeometry, amountFormatter, sectorPath, sumAmounts, sharesOf, shareTexts, itemColors, useTheme } from 'svgdiagram-ai/kit';

export function layoutPie(parameters, measureText, options, localize = englishLabels) {
  const { padding, gap, textScale } = styleGeometry(options), style = styleText(options);
  const total = sumAmounts(parameters.segments.map(segment => segment.value));
  const format = amountFormatter(parameters.segments.map(segment => segment.value), parameters, localize.language);
  const shares = sharesOf(parameters.segments.map(segment => segment.value));
  const texts = shareTexts(parameters.segments.map(segment => segment.value), localize.language);
  let y = padding;
  const entries = parameters.segments.map((segment, i) => {
    const block = wrapTitleBlock({ title: segment.label, description: parameters.suffix === "%" ? format(segment.value) : `${format(segment.value)} · ${texts[i].startsWith("<") ? "" : "~"}${texts[i]}` }, { maxWidth: 240 * textScale, wordCap: 600, measureText, style });
    const entry = { block, y, start: i ? sumAmounts(parameters.segments.slice(0, i).map(s => s.value)) / total * 360 : 0,
      end: i === parameters.segments.length - 1 ? 360 : sumAmounts(parameters.segments.slice(0, i + 1).map(s => s.value)) / total * 360 };
    y += block.height + gap;
    return entry;
  });
  const radius = 128 * textScale, height = Math.max(radius * 2 + padding * 2, y - gap + padding);
  const legendX = padding + radius * 2 + gap * 2 + 16;
  return { entries, options, radius, cx: padding + radius, cy: height / 2, legendX, legendOffset: (height - (y - gap + padding)) / 2,
    width: legendX + Math.max(...entries.map(entry => entry.block.width)) + padding, height };
}
function PieBody({ layout: l }) {
  const theme = useTheme(), paints = itemColors(l.entries.length, { colors: 'palette', palette: l.options.palette || theme.colors.palette });
  return <g>{l.entries.map((entry, i) => <g key={i}>
    {entry.end > entry.start && <path d={sectorPath({ cx: l.cx, cy: l.cy, inner: 0, outer: l.radius, start: entry.start, end: entry.end })} fill={paints[i]} stroke={theme.colors.surface} strokeWidth={1} />}
    <circle cx={l.legendX - 14} cy={entry.y + l.legendOffset + 9} r={5} fill={paints[i]} />
    <TitleBlock titleBlock={entry.block} x={l.legendX} y={entry.y + l.legendOffset} />
  </g>)}</g>;
}
export function renderBody(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPie(parameters, measureText, options, localize);
  return { body: <PieBody layout={layout} />, width: layout.width, height: layout.height };
}
