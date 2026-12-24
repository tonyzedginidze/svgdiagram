import React from "react";
import {
  englishLabels,
  Connector, LINE_WIDTHS, LegendItem, Marker, Surface, TextLines, amountFormatter, evenCeil, markerExtent, measureLegendItem, measureLines, roundCoordinate, styleGeometry,
  styleText, useTheme, valueScale, wrapLines,
} from "svgdiagram-ai/kit";

// Row labels share one column; the shared scale has about ticks round marks, at least their widest label and a gap apart,
// and the room beside the plot holds the widest value label on each side, since the lower value of a row is labeled to
// its left and the higher to its right.
const PLOT = Object.freeze({ width: 320, labelWidth: 180, labelWordCap: 360, valueGap: 8, axisGap: 8, ticks: 5, markerSize: "sm", legendWidth: 220 });

export function layoutDumbbell({ changes, beforeLabel, afterLabel, prefix, suffix }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), style = styleText(options), scale = treatment.textScale;
  const values = changes.flatMap((row) => [row.before, row.after]);
  const axis = valueScale(values, { ticks: PLOT.ticks });
  const formatValue = amountFormatter(values, { prefix, suffix }, localize.language), formatTick = amountFormatter(axis.ticks, { prefix, suffix }, localize.language);
  const legend = [beforeLabel, afterLabel].map((name) => measureLegendItem({ label: name }, { size: "sm", shape: "circle", maxWidth: PLOT.legendWidth * scale, measureText, style }));
  const legendHeight = Math.max(...legend.map((item) => item.height));
  const labels = changes.map((row) => wrapLines(row.aspect, { style: style.title, maxWidth: PLOT.labelWidth * scale, wordCap: PLOT.labelWordCap * scale, measureText }));
  const texts = changes.map((row) => ({ before: measureLines([formatValue(row.before)], { style: style.title, measureText }), after: measureLines([formatValue(row.after)], { style: style.title, measureText }) }));
  const ticks = axis.ticks.map((value) => measureLines([formatTick(value)], { style: style.description, measureText }));
  const reach = markerExtent(PLOT.markerSize);
  const labelColumn = Math.max(...labels.map((label) => label.width));
  const valueSpace = Math.max(...texts.flatMap((text) => [text.before.width, text.after.width])) + PLOT.valueGap + reach;
  const plotLeft = treatment.padding + labelColumn + treatment.gap + valueSpace;
  const plotWidth = Math.max(PLOT.width, axis.minimumLength(ticks.map((tick) => tick.width), treatment.gap));
  const xOf = (value) => roundCoordinate(plotLeft + axis.position(value) * plotWidth);
  const rowHeight = Math.max(...labels.map((label) => label.height), ...texts.flatMap((text) => [text.before.height, text.after.height]), 2 * reach);
  const pitch = rowHeight + treatment.gap;
  const rowsTop = treatment.padding + legendHeight + treatment.gap;
  const rowsBottom = rowsTop + changes.length * pitch - treatment.gap;
  const tickTop = rowsBottom + PLOT.axisGap;
  const rows = changes.map((row, index) => {
    const center = rowsTop + index * pitch + rowHeight / 2;
    const [before, after] = [xOf(row.before), xOf(row.after)];
    const lower = row.before <= row.after ? "before" : "after";
    return { center, label: labels[index], text: texts[index], before, after, lower, equal: row.before === row.after };
  });
  return {
    width: evenCeil(plotLeft + plotWidth + valueSpace + treatment.padding), height: evenCeil(tickTop + Math.max(...ticks.map((tick) => tick.height)) + treatment.padding), treatment,
    legend, rowsTop, rowsBottom, plotLeft, reach, valueSpace, rows,
    gridlines: axis.ticks.map((value, index) => ({ x: xOf(value), tick: ticks[index], top: tickTop })),
  };
}

export function DumbbellBody({ layout, options }) {
  const theme = useTheme();
  const { width, height, treatment, legend, rowsTop, rowsBottom, reach, rows, gridlines } = layout;
  const [beforeColor, afterColor] = options.accents;
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={theme.colors.soft} border={false} finish="flat" />
    {legend.map((item, index) => <LegendItem key={index} legendItem={item} x={treatment.padding + (index ? legend[0].width + treatment.gap : 0)} y={treatment.padding} color={options.accents[index]} />)}
    {gridlines.map(({ x, tick, top }, index) => <g key={index}>
      <Connector x1={x} y1={rowsTop - treatment.gap / 2} x2={x} y2={rowsBottom + PLOT.axisGap / 2} head={false} color={index ? theme.colors.edge : theme.colors.line} lineWidth={LINE_WIDTHS.hairline} />
      <TextLines textLines={tick} x={x} y={top} anchor="middle" textColor={theme.colors.muted} />
    </g>)}
    {rows.map((row, index) => {
      const [low, high] = row.lower === "before" ? [row.before, row.after] : [row.after, row.before];
      const lowText = row.text[row.lower], highText = row.text[row.lower === "before" ? "after" : "before"];
      return <g key={index}>
        <TextLines textLines={row.label} x={treatment.padding} y={row.center - row.label.height / 2} />
        {high - low > 2 * reach && <Connector x1={low + reach} y1={row.center} x2={high - reach} y2={row.center} head={false} color={theme.colors.line} lineWidth={LINE_WIDTHS.regular} cap="round" />}
        <Marker x={row.before} y={row.center} size={PLOT.markerSize} color={beforeColor} backdrop={theme.colors.soft} />
        <Marker x={row.after} y={row.center} size={PLOT.markerSize} color={afterColor} backdrop={theme.colors.soft} />
        {!row.equal && <TextLines textLines={lowText} x={low - reach - PLOT.valueGap} y={row.center - lowText.height / 2} anchor="end" />}
        <TextLines textLines={highText} x={high + reach + PLOT.valueGap} y={row.center - highText.height / 2} />
      </g>;
    })}
  </g>;
}
