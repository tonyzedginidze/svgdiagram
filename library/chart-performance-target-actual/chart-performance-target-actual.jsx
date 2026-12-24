import React from 'react';
import { englishLabels, layoutCategoryPlot, CategoryPlotAxes, measureChartLegend, ChartLegend, amountFormatter, Surface, Connector, TitleBlock, useTheme } from 'svgdiagram-ai/kit';

export function layoutPerformance(parameters, measureText, options, localize = englishLabels) {
  const values = parameters.metrics.flatMap(entry => [entry.value, entry.target]);
  const format = amountFormatter(values, parameters, localize.language);
  const legend = measureChartLegend([parameters.beforeLabel, parameters.afterLabel], measureText, options);
  const plot = layoutCategoryPlot({ language: localize.language, labels: parameters.metrics.map(entry => entry.label), values,
    valueLabels: parameters.metrics.map(entry => `${format(entry.value)} / ${format(entry.target)}`), horizontal: true, top: legend.height, minimumWidth: legend.width, measureText, options });
  return { ...plot, options, legend, metrics: parameters.metrics };
}
function PerformanceBody({ layout: l }) {
  const theme = useTheme(), accent = l.options.accent ?? theme.colors.accent;
  return <g><CategoryPlotAxes layout={l} /><ChartLegend legend={l.legend} colors={[accent, theme.colors.strong]} y={l.padding} />
    {l.metrics.map((entry, i) => { const y = l.top + (i + 0.5) * l.pitch; return <g key={i}>
      <Surface x={l.x} y={y - 16} width={l.length} height={32} fill={theme.colors.edge} border={false} />
      <rect x={l.x} y={y - 16} width={l.scale.position(entry.value) * l.length} height={32} fill={accent} />
      <Connector x1={l.x + l.scale.position(entry.target) * l.length} y1={y - 23} x2={l.x + l.scale.position(entry.target) * l.length} y2={y + 23} color={theme.colors.strong} lineWidth={2} />
      <TitleBlock titleBlock={l.annotations[i]} x={l.x + l.length + l.gap} y={y - l.annotations[i].height / 2} />
    </g>; })}</g>;
}
export function renderBody(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutPerformance(parameters, measureText, options, localize);
  return { body: <PerformanceBody layout={layout} />, width: layout.width, height: layout.height };
}
