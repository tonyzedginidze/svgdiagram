import React from 'react';
import { englishLabels, layoutCategoryPlot, CategoryPlotAxes, amountFormatter, TitleBlock, useTheme } from 'svgdiagram-ai/kit';

export function layoutTrend(parameters, measureText, options, localize = englishLabels) {
  const values = parameters.entries.map(entry => entry.value);
  const format = amountFormatter(values, parameters, localize.language);
  const plot = layoutCategoryPlot({ language: localize.language, labels: parameters.entries.map(entry => entry.label), values, valueLabels: values.map(format), measureText, options });
  return { ...plot, options, points: values.map((value, i) => ({ x: plot.x + (i + 0.5) * plot.pitch, y: plot.top + (1 - plot.scale.position(value)) * plot.plotHeight })) };
}
function TrendBody({ layout: l }) {
  const theme = useTheme(), accent = l.options.accent ?? theme.colors.accent;
  return <g><CategoryPlotAxes layout={l} />
    <path d={l.points.map((point, i) => `${i ? 'L' : 'M'}${point.x} ${point.y}`).join(' ')} fill="none" stroke={accent} strokeWidth={2} />
    {l.points.map((point, i) => <g key={i}><circle cx={point.x} cy={point.y} r={5} fill={accent} />
      <TitleBlock titleBlock={l.annotations[i]} x={point.x} y={point.y - l.annotations[i].height - 10} anchor="middle" />
    </g>)}
  </g>;
}
export function renderBody(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutTrend(parameters, measureText, options, localize);
  return { body: <TrendBody layout={layout} />, width: layout.width, height: layout.height };
}
