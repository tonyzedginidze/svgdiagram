import React from "react";
import { englishLabels, Connector, Surface, TextLines, amountFormatter, evenCeil, itemColors, measureLines, styleGeometry, styleText, useTheme, wrapLines } from "svgdiagram-ai/kit";
const BAR = Object.freeze({ height: 18, plotWidth: 360, labelWidth: 220, wordCap: 480, valueGap: 10 });
export function layoutBarChart({ bars, prefix, suffix }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), style = styleText(options);
  const format = amountFormatter(bars.map(bar => bar.value), { prefix, suffix }, localize.language);
  const labels = bars.map(bar => wrapLines(bar.label, { style: style.title, maxWidth: BAR.labelWidth * treatment.textScale, wordCap: BAR.wordCap, measureText }));
  const values = bars.map(bar => measureLines([format(bar.value)], { style: style.title, measureText }));
  const zero = measureLines(["0"], { style: style.description, measureText });
  const labelWidth = Math.max(...labels.map(label => label.width));
  const baseline = treatment.padding + labelWidth + treatment.gap;
  const peak = Math.max(...bars.map(bar => bar.value));
  const plotWidth = peak ? BAR.plotWidth : 0;
  const rowHeight = Math.max(BAR.height, ...labels.map(label => label.height), ...values.map(value => value.height));
  const pitch = rowHeight + treatment.gap;
  const rows = bars.map((bar, index) => { const length = peak ? bar.value / peak * plotWidth : 0; return { label: labels[index], value: values[index], amount: bar.value, length, center: treatment.padding + index * pitch + rowHeight / 2, valueX: baseline + length + BAR.valueGap }; });
  const baselineBottom = treatment.padding + bars.length * pitch - treatment.gap;
  const zeroY = baselineBottom + treatment.gap / 2;
  return { width: evenCeil(Math.max(...rows.map(row => row.valueX + row.value.width)) + treatment.padding), height: evenCeil(zeroY + zero.height + treatment.padding), rows, baseline, baselineBottom, zero, zeroY, rowHeight, peak, plotWidth, treatment };
}
export function BarChartBody({ layout, options }) {
  const theme = useTheme(), { width, height, baseline, baselineBottom, rows, zero, zeroY, treatment } = layout;
  const colors = itemColors(rows.length, { ...options, palette: options.palette || theme.colors.palette });
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={theme.colors.soft} border={false} finish="flat" />
    {rows.map((row, index) => <g key={index}>
      <TextLines textLines={row.label} x={treatment.padding} y={row.center - row.label.height / 2} />
      {row.length > 0 && <rect x={baseline} y={row.center - BAR.height / 2} width={row.length} height={BAR.height} fill={colors[index]} />}
      <TextLines textLines={row.value} x={row.valueX} y={row.center - row.value.height / 2} />
    </g>)}
    <Connector x1={baseline} y1={treatment.padding} x2={baseline} y2={baselineBottom} head={false} />
    <TextLines textLines={zero} x={baseline} y={zeroY} anchor="middle" />
  </g>;
}
