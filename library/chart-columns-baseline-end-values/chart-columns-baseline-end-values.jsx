import React from "react";
import { englishLabels, Connector, Surface, TextLines, amountFormatter, evenCeil, roundCoordinate, styleGeometry, styleText, useTheme, valuePosition, wrapLines } from "svgdiagram-ai/kit";

// Columns share one width and pitch; the plot height is the span from the lowest to the highest value, and labels wrap
// under their column, widening it for one whole long word.
const COLUMN = Object.freeze({ width: 44, plotHeight: 200, labelWidth: 96, wordCap: 220, valueGap: 6 });

export function layoutColumnChart({ bars, prefix, suffix }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), style = styleText(options);
  const format = amountFormatter(bars.map((bar) => bar.value), { prefix, suffix }, localize.language);
  const values = bars.map((bar) => wrapLines(format(bar.value), { style: style.title, maxWidth: COLUMN.labelWidth * treatment.textScale, wordCap: COLUMN.wordCap * treatment.textScale, measureText }));
  const labels = bars.map((bar) => wrapLines(bar.label, { style: style.description, maxWidth: COLUMN.labelWidth * treatment.textScale, wordCap: COLUMN.wordCap * treatment.textScale, measureText }));
  const columnWidth = evenCeil(Math.max(COLUMN.width, ...values.map((value) => value.width)));
  const slotWidth = evenCeil(Math.max(columnWidth, ...labels.map((label) => label.width)));
  const pitch = slotWidth + treatment.gap;
  const lowest = Math.min(0, ...bars.map((bar) => bar.value)), highest = Math.max(0, ...bars.map((bar) => bar.value));
  const plotHeight = highest === lowest ? 0 : COLUMN.plotHeight;
  const position = (value) => valuePosition(value, lowest, highest);
  const valueHeight = Math.max(...values.map((value) => value.height));
  const headroom = bars.some((bar) => bar.value >= 0) ? valueHeight + COLUMN.valueGap : 0;
  const footroom = bars.some((bar) => bar.value < 0) ? valueHeight + COLUMN.valueGap : 0;
  const plotTop = treatment.padding + headroom;
  const baseline = roundCoordinate(plotTop + (1 - position(0)) * plotHeight);
  const labelsTop = roundCoordinate(plotTop + plotHeight + footroom + treatment.gap);
  const columns = bars.map((bar, index) => {
    const length = Math.abs(position(bar.value) - position(0)) * plotHeight;
    const center = treatment.padding + slotWidth / 2 + index * pitch;
    const rising = bar.value >= 0;
    return {
      center, length: roundCoordinate(length), top: roundCoordinate(rising ? baseline - length : baseline), value: values[index], label: labels[index],
      valueY: roundCoordinate(rising ? baseline - length - COLUMN.valueGap - values[index].height : baseline + length + COLUMN.valueGap),
    };
  });
  const width = evenCeil(2 * treatment.padding + bars.length * slotWidth + (bars.length - 1) * treatment.gap);
  return { width, height: evenCeil(labelsTop + Math.max(...labels.map((label) => label.height)) + treatment.padding), treatment, columnWidth, baseline, labelsTop, columns };
}

export function ColumnChartBody({ layout, options }) {
  const theme = useTheme();
  const { width, height, treatment, columnWidth, baseline, labelsTop, columns } = layout;
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={theme.colors.soft} border={false} finish="flat" />
    {columns.map((column, index) => <g key={index}>
      {column.length > 0 && <rect x={column.center - columnWidth / 2} y={column.top} width={columnWidth} height={column.length} fill={options.accent} />}
      <TextLines textLines={column.value} x={column.center} y={column.valueY} anchor="middle" />
      <TextLines textLines={column.label} x={column.center} y={labelsTop} anchor="middle" textColor={theme.colors.muted} />
    </g>)}
    <Connector x1={treatment.padding} y1={baseline} x2={width - treatment.padding} y2={baseline} head={false} />
  </g>;
}
