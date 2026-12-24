import React from 'react';
import { englishLabels, layoutCategoryPlot, CategoryPlotAxes, amountFormatter, sumAmounts, Connector, TitleBlock, useTheme } from 'svgdiagram-ai/kit';

export function layoutWaterfall(parameters, measureText, options, localize = englishLabels) {
  const running = parameters.changes.map((_, i) => sumAmounts([parameters.value, ...parameters.changes.slice(0, i + 1).map(entry => entry.value)]));
  const bars = [{ label: parameters.beforeLabel, value: parameters.value, start: 0, end: parameters.value, total: true },
    ...parameters.changes.map((entry, i) => ({ ...entry, start: i ? running[i - 1] : parameters.value, end: running[i] })),
    { label: parameters.afterLabel, value: running.at(-1), start: 0, end: running.at(-1), total: true }];
  const format = amountFormatter(bars.map(bar => bar.value), parameters, localize.language);
  const plot = layoutCategoryPlot({ language: localize.language, labels: bars.map(bar => bar.label), values: bars.flatMap(bar => [bar.start, bar.end]),
    valueLabels: bars.map(bar => `${!bar.total && bar.value > 0 ? '+' : ''}${format(bar.value)}`), measureText, options });
  return { ...plot, options, bars };
}
function WaterfallBody({ layout: l }) {
  const theme = useTheme(), accent = l.options.accent ?? theme.colors.accent, bottom = l.top + l.plotHeight;
  const y = value => bottom - l.scale.position(value) * l.plotHeight;
  return <g><CategoryPlotAxes layout={l} />{l.bars.map((bar, i) => {
    const x = l.x + (i + 0.5) * l.pitch;
    return <g key={i}>
      <rect x={x - 24} y={Math.min(y(bar.start), y(bar.end))} width={48} height={Math.abs(y(bar.start) - y(bar.end))} fill={bar.total ? accent : theme.colors.rule} />
      {bar.value === 0 && <Connector x1={x - 24} y1={y(bar.end)} x2={x + 24} y2={y(bar.end)} lineWidth={2} />}
      {i < l.bars.length - 1 && <Connector x1={x + 24} y1={y(bar.end)} x2={x + l.pitch - 24} y2={y(bar.end)} dash="dashed" lineWidth={1} />}
      <TitleBlock titleBlock={l.annotations[i]} x={x} y={Math.min(y(bar.start), y(bar.end)) - l.annotations[i].height - 8} anchor="middle" />
    </g>;
  })}</g>;
}
export function renderBody(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutWaterfall(parameters, measureText, options, localize);
  return { body: <WaterfallBody layout={layout} />, width: layout.width, height: layout.height };
}
