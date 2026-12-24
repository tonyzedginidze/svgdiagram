import React from 'react';
import { layoutCategoryPlot, CategoryPlotAxes, measureChartLegend, ChartLegend } from './category-plot.jsx';
import { sumAmounts } from '../layout/amount-sum.js';
import { amountFormatter } from '../text/amount-format.js';
import { TitleBlock } from '../primitives/text-lines.jsx';
import { itemColors } from '../color/palette.js';
import { useTheme } from '../themes/theme-context.js';

export function layoutSeriesPlot(parameters, measureText, options, mode, language) {
  const { categories, series, prefix, suffix } = parameters;
  const stacked = mode.startsWith('stacked');
  const horizontal = mode === 'stacked-horizontal';
  const totals = stacked ? categories.map((_, i) => sumAmounts(series.map(s => s.values[i]))) : [];
  const values = stacked ? totals : series.flatMap(s => s.values);
  const format = amountFormatter(values, { prefix, suffix }, language);
  const legend = measureChartLegend(series.map(s => s.name + (prefix || suffix ? ` (${[prefix, suffix].filter(Boolean).join(' ')})` : '')), measureText, options);
  const plot = layoutCategoryPlot({ language, labels: categories, values, valueLabels: totals.map(format), horizontal, top: legend.height, minimumWidth: Math.max(620, legend.width), measureText, options });
  const starts = stacked ? categories.map((_, i) => series.map((_, j) => j ? sumAmounts(series.slice(0, j).map(s => s.values[i])) : 0)) : [];
  const positions = series.map((s, j) => s.values.map((value, i) => {
    const start = stacked ? starts[i][j] : 0, end = stacked ? sumAmounts([start, value]) : value;
    return { x: plot.x + (i + 0.5) * plot.pitch, y: plot.top + (1 - plot.scale.position(value)) * plot.plotHeight,
      start: plot.scale.position(start), end: plot.scale.position(end) };
  }));
  return { ...plot, mode, options, legend, series, positions, totals };
}

export function SeriesPlotBody({ layout: l }) {
  const theme = useTheme();
  const paints = itemColors(l.series.length, { colors: 'palette', palette: l.options.palette || theme.colors.palette, accent: theme.colors.accent });
  const bottom = l.top + l.plotHeight, zero = l.top + (1 - l.scale.position(0)) * l.plotHeight;
  return <g>
    <CategoryPlotAxes layout={l} />
    <ChartLegend legend={l.legend} colors={paints} y={l.padding} />
    {l.positions.map((points, j) => <g key={j}>
      {l.mode.startsWith('stacked') ? points.map((point, i) => l.horizontal ?
        <rect key={i} x={l.x + point.start * l.length} y={l.top + i * l.pitch + l.pitch * 0.23} width={(point.end - point.start) * l.length} height={l.pitch * 0.54} fill={paints[j]} /> :
        <rect key={i} x={point.x - 24} y={bottom - point.end * l.plotHeight} width={48} height={(point.end - point.start) * l.plotHeight} fill={paints[j]} />) : <g>
        {l.mode === 'area' && <path d={`M${points[0].x} ${zero} ${points.map(point => `L${point.x} ${point.y}`).join(' ')} L${points.at(-1).x} ${zero} Z`} fill={paints[j]} fillOpacity={0.16} />}
        <path d={points.map((point, i) => `${i ? 'L' : 'M'}${point.x} ${point.y}`).join(' ')} fill="none" stroke={paints[j]} strokeWidth={2} />
        {points.map((point, i) => <circle key={i} cx={point.x} cy={point.y} r={4} fill={paints[j]} />)}
      </g>}
    </g>)}
    {l.annotations.map((block, i) => <TitleBlock key={i} titleBlock={block}
      x={l.horizontal ? l.x + l.scale.position(l.totals[i]) * l.length + l.gap : l.x + (i + 0.5) * l.pitch}
      y={l.horizontal ? l.top + (i + 0.5) * l.pitch - block.height / 2 : bottom - l.scale.position(l.totals[i]) * l.plotHeight - block.height - 8}
      anchor={l.horizontal ? 'start' : 'middle'} />)}
  </g>;
}
