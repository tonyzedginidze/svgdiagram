import React from 'react';
import { wrapTitleBlock, measureLines } from '../text/text-blocks.js';
import { TitleBlock, TextLines } from '../primitives/text-lines.jsx';
import { Connector } from '../primitives/connector.jsx';
import { Surface } from '../primitives/surface.jsx';
import { useTheme } from '../themes/theme-context.js';
import { styleGeometry, styleText } from './design-styles.js';
import { amountFormatter } from '../text/amount-format.js';
import { valueScale } from '../layout/value-scale.js';

export function measureChartLabels(labels, measureText, options, width = 120) {
  return labels.map(title => wrapTitleBlock({ title }, { maxWidth: width * styleGeometry(options).textScale, wordCap: 480, measureText, style: styleText(options) }));
}

export function measureChartLegend(labels, measureText, options) {
  const { padding, gap } = styleGeometry(options);
  const blocks = measureChartLabels(labels, measureText, options, 180);
  let x = padding;
  const entries = blocks.map(block => { const entry = { block, x: x + 18 }; x += block.width + gap + 18; return entry; });
  return { entries, width: x - gap + padding, height: Math.max(...blocks.map(block => block.height)) + gap + padding };
}

export function ChartLegend({ legend, colors, y = 0 }) {
  return <g>{legend.entries.map(({ block, x }, i) => <g key={i}>
    <circle cx={x - 10} cy={y + block.height / 2} r={4} fill={colors[i]} />
    <TitleBlock titleBlock={block} x={x} y={y} />
  </g>)}</g>;
}

const PLOT_ANNOTATION = Object.freeze({ insetX: 2, insetY: 1, radius: 2 });

export function plotAnnotationCorners({ x, y, width, height }) {
  return [[x - PLOT_ANNOTATION.insetX, y - PLOT_ANNOTATION.insetY], [x + width + PLOT_ANNOTATION.insetX, y + height + PLOT_ANNOTATION.insetY]];
}

export function PlotAnnotation({ x, y, width, height, children }) {
  const theme = useTheme();
  const [[left, top], [right, bottom]] = plotAnnotationCorners({ x, y, width, height });
  return <g className="diagram-plot-annotation">
    <Surface x={left} y={top} width={right - left} height={bottom - top} radius={PLOT_ANNOTATION.radius} fill={theme.colors.soft} border={false} lift={false} finish="flat" />
    {children}
  </g>;
}

export function layoutCategoryPlot({ language, labels, values, valueLabels = [], horizontal = false, top = 24, minimumWidth = 600, measureText, options }) {
  const { padding, gap, textScale } = styleGeometry(options), style = styleText(options);
  const scale = valueScale(values.every(value => value === 0) ? [0, 1] : [0, ...values], { ticks: 5 });
  const format = amountFormatter(scale.ticks, undefined, language);
  const ticks = scale.ticks.map(value => ({ value, position: scale.position(value), text: measureLines([format(value)], { style: style.description, measureText }) }));
  const categories = measureChartLabels(labels, measureText, options);
  const annotations = measureChartLabels(valueLabels, measureText, options, 200);
  const annotationWidth = Math.max(0, ...annotations.map(block => block.width));
  const annotationHeight = Math.max(0, ...annotations.map(block => block.height));
  const categoryWidth = Math.max(...categories.map(block => block.width)), categoryHeight = Math.max(...categories.map(block => block.height));
  const tickWidth = Math.max(...ticks.map(tick => tick.text.width)), tickHeight = Math.max(...ticks.map(tick => tick.text.height));
  if (horizontal) {
    const x = padding + categoryWidth + gap + tickWidth / 2;
    const length = Math.max(360 * textScale, scale.minimumLength(ticks.map(tick => tick.text.width), gap));
    const pitch = Math.max(54 * textScale, categoryHeight + gap, annotationHeight + gap);
    const plotHeight = pitch * categories.length;
    return { horizontal, scale, ticks, categories, annotations, annotationWidth, annotationHeight, x, top: top + gap, length, pitch, plotHeight,
      width: Math.max(minimumWidth, x + length + gap + annotationWidth + padding + tickWidth / 2), height: top + gap + plotHeight + tickHeight + gap + padding, gap, padding };
  }
  const x = padding + tickWidth + gap;
  const pitch = Math.max(90 * textScale, categoryWidth + gap, annotationWidth + gap);
  const length = Math.max(minimumWidth - x - padding, pitch * categories.length);
  const actualPitch = length / categories.length;
  const plotHeight = Math.max(220 * textScale, scale.minimumLength(ticks.map(tick => tick.text.height), gap));
  return { horizontal, scale, ticks, categories, annotations, annotationWidth, annotationHeight, x, top: top + annotationHeight + gap,
    length, pitch: actualPitch, plotHeight, width: x + length + padding, height: top + annotationHeight + gap + plotHeight + gap + categoryHeight + padding + tickHeight / 2, gap, padding };
}

export function CategoryPlotAxes({ layout: l }) {
  const theme = useTheme();
  const bottom = l.top + l.plotHeight;
  return <g>
    <Surface x={l.x} y={l.top} width={l.length} height={l.plotHeight} fill={theme.colors.soft} border={false} />
    {l.ticks.map((tick, i) => l.horizontal ? <g key={i}>
      <Connector x1={l.x + tick.position * l.length} y1={l.top} x2={l.x + tick.position * l.length} y2={bottom} lineWidth={1} color={theme.colors.edge} />
      <TextLines textLines={tick.text} x={l.x + tick.position * l.length} y={bottom + 8} anchor="middle" textColor={theme.colors.muted} />
    </g> : <g key={i}>
      <Connector x1={l.x} y1={bottom - tick.position * l.plotHeight} x2={l.x + l.length} y2={bottom - tick.position * l.plotHeight} lineWidth={1} color={theme.colors.edge} />
      <TextLines textLines={tick.text} x={l.x - l.gap} y={bottom - tick.position * l.plotHeight - tick.text.height / 2} anchor="end" textColor={theme.colors.muted} />
    </g>)}
    {l.categories.map((block, i) => <TitleBlock key={i} titleBlock={block}
      x={l.horizontal ? l.padding : l.x + (i + 0.5) * l.pitch}
      y={l.horizontal ? l.top + (i + 0.5) * l.pitch - block.height / 2 : bottom + l.gap}
      anchor={l.horizontal ? 'start' : 'middle'} />)}
  </g>;
}
