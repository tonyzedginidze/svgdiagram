import React from 'react';
import { englishLabels, layoutCategoryPlot, CategoryPlotAxes, measureChartLegend, ChartLegend, amountFormatter, Connector, TitleBlock, itemColors, useTheme } from 'svgdiagram-ai/kit';

export function layoutVerticalDumbbell(parameters, measureText, options, localize = englishLabels) {
  const values = parameters.changes.flatMap(entry => [entry.before, entry.after]);
  const format = amountFormatter(values, parameters, localize.language);
  const legend = measureChartLegend([parameters.beforeLabel, parameters.afterLabel], measureText, options);
  const plot = layoutCategoryPlot({ language: localize.language, labels: parameters.changes.map(entry => entry.aspect), values,
    valueLabels: parameters.changes.map(entry => `${format(entry.before)} / ${format(entry.after)}`), top: legend.height, minimumWidth: Math.max(620, legend.width), measureText, options });
  return { ...plot, options, legend, changes: parameters.changes };
}
function VerticalDumbbellBody({ layout: l }) {
  const theme = useTheme(), colors = itemColors(2, { colors: 'palette', palette: l.options.palette || theme.colors.palette });
  const y = value => l.top + (1 - l.scale.position(value)) * l.plotHeight;
  return <g><CategoryPlotAxes layout={l} /><ChartLegend legend={l.legend} colors={colors} y={l.padding} />
    {l.changes.map((entry, i) => { const x = l.x + (i + 0.5) * l.pitch; return <g key={i}>
      {entry.before !== entry.after && <Connector x1={x} y1={y(entry.before)} x2={x} y2={y(entry.after)} lineWidth={2} />}
      <circle cx={x} cy={y(entry.before)} r={6} fill={colors[0]} />
      <circle cx={x} cy={y(entry.after)} r={entry.before === entry.after ? 3 : 6} fill={colors[1]} />
      <TitleBlock titleBlock={l.annotations[i]} x={x} y={Math.min(y(entry.before), y(entry.after)) - l.annotations[i].height - 10} anchor="middle" />
    </g>; })}
  </g>;
}
export function renderBody(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutVerticalDumbbell(parameters, measureText, options, localize);
  return { body: <VerticalDumbbellBody layout={layout} />, width: layout.width, height: layout.height };
}
