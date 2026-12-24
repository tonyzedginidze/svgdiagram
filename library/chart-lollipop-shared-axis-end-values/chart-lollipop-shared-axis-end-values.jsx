import React from "react";
import {
  englishLabels,
  Connector,
  LINE_WIDTHS,
  Marker,
  Surface,
  TextLines,
  amountFormatter,
  evenCeil,
  itemColors,
  markerExtent,
  measureLines,
  roundCoordinate,
  styleGeometry,
  styleText,
  useTheme,
  valueScale,
  wrapLines,
} from "svgdiagram-ai/kit";

const PLOT = Object.freeze({
  width: 320,
  labelWidth: 200,
  labelWordCap: 400,
  valueGap: 8,
  axisGap: 10,
  ticks: 5,
  markerSize: "sm",
  stemWeight: LINE_WIDTHS.regular,
});

export function layoutLollipop({ bars, prefix, suffix }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), style = styleText(options), scale = treatment.textScale;
  const rawValues = bars.map((bar) => bar.value);
  // Include explicit zero in scale so baseline is always represented
  const scaleValues = [...rawValues, 0];
  const axis = valueScale(scaleValues, { ticks: PLOT.ticks });

  const formatValue = amountFormatter(rawValues, { prefix, suffix }, localize.language);
  const formatTick = amountFormatter(axis.ticks, { prefix, suffix }, localize.language);

  const labels = bars.map((bar) =>
    wrapLines(bar.label, {
      style: style.title,
      maxWidth: PLOT.labelWidth * scale,
      wordCap: PLOT.labelWordCap * scale,
      measureText,
    })
  );

  const valueTexts = bars.map((bar) =>
    measureLines([formatValue(bar.value)], { style: style.title, measureText })
  );

  const ticks = axis.ticks.map((val) =>
    measureLines([formatTick(val)], { style: style.description, measureText })
  );

  const reach = markerExtent(PLOT.markerSize);
  const labelColumn = Math.max(...labels.map((label) => label.width));

  // Determine required space for value labels on left (negative values) and right (positive / zero values)
  const negBars = bars.filter((b) => b.value < 0);
  const leftValueWidths = negBars.map((b) => valueTexts[bars.indexOf(b)].width);
  const leftValueSpace = Math.max(ticks[0].width / 2, leftValueWidths.length
    ? Math.max(...leftValueWidths) + PLOT.valueGap + reach
    : reach);

  const posBars = bars.filter((b) => b.value >= 0);
  const rightValueWidths = posBars.map((b) => valueTexts[bars.indexOf(b)].width);
  const rightValueSpace = Math.max(ticks.at(-1).width / 2, rightValueWidths.length
    ? Math.max(...rightValueWidths) + PLOT.valueGap + reach
    : reach);

  const plotLeft = treatment.padding + labelColumn + treatment.gap + leftValueSpace;
  const plotWidth = Math.max(PLOT.width, axis.minimumLength(ticks.map((tick) => tick.width), treatment.gap));
  const plotRight = plotLeft + plotWidth;

  const xOf = (value) => roundCoordinate(plotLeft + axis.position(value) * plotWidth);

  const xZero = xOf(0);

  const rowHeight = Math.max(
    ...labels.map((label) => label.height),
    ...valueTexts.map((vt) => vt.height),
    2 * reach
  );
  const pitch = rowHeight + treatment.gap;
  const rowsTop = treatment.padding;
  const rowsBottom = rowsTop + bars.length * pitch - treatment.gap;
  const tickTop = rowsBottom + PLOT.axisGap;

  const rows = bars.map((bar, index) => {
    const center = rowsTop + index * pitch + rowHeight / 2;
    const xDot = xOf(bar.value);
    const isNegative = bar.value < 0;
    const isZero = bar.value === 0;

    let stemX1 = xZero;
    let stemX2 = xDot;
    let stemLength = 0;

    if (!isZero) {
      if (isNegative) {
        stemX1 = xDot + reach;
        stemX2 = xZero;
        stemLength = Math.max(0, stemX2 - stemX1);
      } else {
        stemX1 = xZero;
        stemX2 = xDot - reach;
        stemLength = Math.max(0, stemX2 - stemX1);
      }
    }

    const anchor = isNegative ? "end" : "start";
    const valueX = isNegative
      ? xDot - reach - PLOT.valueGap
      : xDot + reach + PLOT.valueGap;

    return {
      label: labels[index],
      valueText: valueTexts[index],
      center,
      xDot,
      stemX1,
      stemX2,
      stemLength,
      labelX: treatment.padding,
      labelY: center - labels[index].height / 2,
      valueX,
      anchor,
    };
  });

  const gridlines = axis.ticks.map((val, index) => ({
    x: xOf(val),
    tick: ticks[index],
    isZero: val === 0,
  }));

  const maxTickHeight = Math.max(...ticks.map((t) => t.height));

  return {
    width: evenCeil(plotRight + rightValueSpace + treatment.padding),
    height: evenCeil(tickTop + maxTickHeight + treatment.padding),
    treatment,
    rowsTop,
    rowsBottom,
    tickTop,
    gridlines,
    rows,
  };
}

export function LollipopBody({ layout, options }) {
  const theme = useTheme();
  const { width, height, treatment, rowsTop, rowsBottom, tickTop, gridlines, rows } = layout;
  const colors = itemColors(rows.length, {
    ...options,
    accent: options.accent ?? theme.colors.accent,
    palette: options.palette || theme.colors.palette,
  });

  return (
    <g>
      <Surface x={0} y={0} width={width} height={height} fill={theme.colors.soft} border={false} finish="flat" />
      {gridlines.map(({ x, tick, isZero }, index) => (
        <g key={index}>
          <Connector
            x1={x}
            y1={rowsTop - treatment.gap / 2}
            x2={x}
            y2={rowsBottom + PLOT.axisGap / 2}
            head={false}
            color={isZero ? theme.colors.line : theme.colors.edge}
            lineWidth={isZero ? LINE_WIDTHS.regular : LINE_WIDTHS.hairline}
          />
          <TextLines textLines={tick} x={x} y={tickTop} anchor="middle" textColor={theme.colors.muted} />
        </g>
      ))}
      {rows.map((row, index) => {
        const color = colors[index];
        return (
          <g key={index}>
            <TextLines textLines={row.label} x={row.labelX} y={row.labelY} />
            {row.stemLength > 0 && (
              <Connector
                x1={row.stemX1}
                y1={row.center}
                x2={row.stemX2}
                y2={row.center}
                head={false}
                color={color}
                lineWidth={PLOT.stemWeight}
                cap="round"
              />
            )}
            <Marker x={row.xDot} y={row.center} size={PLOT.markerSize} color={color} backdrop={theme.colors.soft} />
            <TextLines
              textLines={row.valueText}
              x={row.valueX}
              y={row.center - row.valueText.height / 2}
              anchor={row.anchor}
            />
          </g>
        );
      })}
    </g>
  );
}
