import React from "react";
import {
  englishLabels,
  Surface,
  Connector,
  Marker,
  TextLines,
  TYPE_SCALE,
  wrapLines,
  measureLines,
  markerExtent,
  styleGeometry,
  styleText,
  valueScale,
  amountFormatter,
  accentTint,
  useTheme,
  evenCeil,
  roundCoordinate,
  flowRows,
} from "svgdiagram-ai/kit";

// One panel: its plot width and least plot height, the inner padding around its header and plot, and the gap between them.
const PANEL = Object.freeze({ plotWidth: 184, plotHeight: 104, pad: 12, headerGap: 8 });
// Panels per row at most; rows fill evenly so a slide-shaped grid never leaves one orphan panel.
const GRID = Object.freeze({ maxColumns: 4 });
// The legend above the grid: swatch length and the gap between swatch, text and entries.
const LEGEND = Object.freeze({ swatch: 22, gap: 8, entryGap: 20 });
// Last-point marker size, and the horizontal inset that keeps it inside its plot.
const POINT = Object.freeze({ size: "sm" });
// Gap between a column's lowest panel and the first/last period labels under it.
const PERIOD = Object.freeze({ gap: 6 });

const columnsFor = (count) => Math.ceil(count / Math.ceil(count / GRID.maxColumns));

export function layoutSmallMultiples({ categories, series, valueLabel, reference, highlight, prefix, suffix }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options),
    style = styleText(options),
    { padding, gap, textScale } = treatment;
  const amounts = [...series.flatMap((entry) => entry.values), ...(reference ? reference.values : [])];
  const scale = valueScale([0, ...amounts], { ticks: 4 });
  const tickFormat = amountFormatter(scale.ticks, { prefix, suffix }, localize.language),
    format = amountFormatter(amounts, { prefix, suffix }, localize.language);
  const ticks = scale.ticks.map((value) => ({ value, text: measureLines([tickFormat(value)], { style: TYPE_SCALE.small, measureText }) }));
  const tickWidth = Math.max(...ticks.map((tick) => tick.text.width));

  const lastValues = series.map((entry) => measureLines([format(entry.values.at(-1))], { style: TYPE_SCALE.bodyStrong, measureText }));
  const plotWidth = evenCeil(Math.max(PANEL.plotWidth * textScale, ...lastValues.map((value) => value.width)));
  const plotHeight = evenCeil(Math.max(PANEL.plotHeight * textScale, scale.minimumLength(ticks.map((tick) => tick.text.height), 4)));
  const panelWidth = plotWidth + 2 * PANEL.pad;
  const inset = markerExtent(POINT.size);

  const lastPeriod = categories.at(-1);
  const headers = series.map((entry, index) => {
    const value = lastValues[index];
    const name = wrapLines(entry.name, { style: style.title, maxWidth: plotWidth, wordCap: plotWidth, measureText });
    return { name, value };
  });
  const nameHeight = Math.max(...headers.map((header) => header.name.height));
  const headerHeight = nameHeight + PERIOD.gap + Math.max(...lastValues.map((value) => value.height));
  const panelHeight = PANEL.pad + headerHeight + PANEL.headerGap + plotHeight + PANEL.pad;

  const periodWidth = plotWidth / 2 - 4;
  const periods = [categories[0], lastPeriod].map((label) =>
    wrapLines(label, { style: TYPE_SCALE.small, maxWidth: periodWidth, wordCap: periodWidth, measureText }),
  );
  const periodNumbers = categories.map((_, index) => measureLines([String(index + 1)], { style: TYPE_SCALE.small, measureText }));
  const numberHeight = Math.max(...periodNumbers.map((block) => block.height));
  const periodHeight = PERIOD.gap * 2 + numberHeight + Math.max(...periods.map((block) => block.height));

  const columns = columnsFor(series.length),
    rows = Math.ceil(series.length / columns);
  const lowest = new Set(Array.from({ length: columns }, (_, column) => {
    let index = column;
    while (index + columns < series.length) index += columns;
    return index;
  }));
  const rowBands = Array.from({ length: rows }, (_, row) =>
    series.some((_, index) => Math.floor(index / columns) === row && lowest.has(index)) ? periodHeight : 0,
  );

  const legendEntries = [
    { kind: "series", text: measureLines([valueLabel], { style: TYPE_SCALE.small, measureText }) },
    ...(reference ? [{ kind: "reference", text: measureLines([localize("{0} · {1} in {2}", [reference.name, format(reference.values.at(-1)), lastPeriod])], { style: TYPE_SCALE.small, measureText }) }] : []),
  ];
  let legendX = 0;
  const legend = legendEntries.map((entry) => {
    const placed = { ...entry, x: legendX };
    legendX += LEGEND.swatch + LEGEND.gap + entry.text.width + LEGEND.entryGap;
    return placed;
  });
  const legendHeight = Math.max(...legendEntries.map((entry) => entry.text.height));

  const left = padding + tickWidth + gap / 2;
  const top = padding + legendHeight + gap;
  const rowTops = rowBands.reduce((tops, band, row) => [...tops, row ? tops[row - 1] + panelHeight + rowBands[row - 1] + gap : top], []);
  const gridRight = left + columns * panelWidth + (columns - 1) * gap;
  const gridBottom = rowTops.at(-1) + panelHeight + rowBands.at(-1);

  const step = (plotWidth - 2 * inset) / (categories.length - 1);
  const pointsOf = (values, plotX, plotY) =>
    values.map((value, index) => ({
      x: roundCoordinate(plotX + inset + index * step),
      y: roundCoordinate(plotY + (1 - scale.position(value)) * plotHeight),
    }));

  const panels = series.map((entry, index) => {
    const column = index % columns,
      row = Math.floor(index / columns);
    const x = left + column * (panelWidth + gap),
      y = rowTops[row];
    const plotX = x + PANEL.pad,
      plotY = y + PANEL.pad + headerHeight + PANEL.headerGap;
    return {
      name: entry.name,
      header: headers[index],
      x,
      y,
      plotX,
      plotY,
      column,
      highlighted: highlight?.name === entry.name,
      points: pointsOf(entry.values, plotX, plotY),
      reference: reference ? pointsOf(reference.values, plotX, plotY) : undefined,
      periods: lowest.has(index) ? y + panelHeight + PERIOD.gap : undefined,
    };
  });

  const note = wrapLines(localize("Every panel shares one scale · Panel values: {0}", [lastPeriod]), {
    style: TYPE_SCALE.small,
    maxWidth: gridRight - padding,
    measureText,
  });
  const periodKey = flowRows(categories.map((period, index) => {
    const text = measureLines([`${index + 1} · ${period}`], { style: TYPE_SCALE.small, measureText });
    return { text, width: text.width };
  }), { maxWidth: gridRight - padding, gap, rowGap: PERIOD.gap, rowHeight: numberHeight });
  const periodKeyY = gridBottom + gap;
  const noteY = periodKeyY + periodKey.height + gap;
  return {
    width: evenCeil(Math.max(gridRight, padding + legendX - LEGEND.entryGap) + padding),
    height: evenCeil(noteY + note.height + padding),
    treatment,
    scale,
    ticks,
    plotWidth,
    plotHeight,
    panelWidth,
    panelHeight,
    headerHeight,
    nameHeight,
    panels,
    periods,
    periodNumbers,
    numberHeight,
    periodKey,
    periodKeyY,
    legend,
    legendY: padding,
    legendHeight,
    note,
    noteY,
    zero: scale.min < 0 && scale.max > 0,
    hasHighlight: Boolean(highlight),
  };
}

const segments = (points) => points.slice(1).map((point, index) => [points[index], point]);

function LineSwatch({ x, y, color, dash, width }) {
  return <Connector x1={x} y1={y} x2={x + LEGEND.swatch} y2={y} color={color} lineWidth={width} dash={dash} cap="round" />;
}

export function SmallMultiplesBody({ layout: l, options }) {
  const theme = useTheme(),
    accent = options.accent ?? theme.colors.accent,
    quiet = theme.colors.muted;
  const lineColor = (panel) => (!l.hasHighlight || panel.highlighted ? accent : quiet);
  const yAt = (panel, value) => roundCoordinate(panel.plotY + (1 - l.scale.position(value)) * l.plotHeight);
  const { padding } = l.treatment;
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" />
      {l.legend.map((entry) => {
        const x = padding + entry.x,
          middle = l.legendY + l.legendHeight / 2;
        return (
          <g key={entry.kind}>
            {entry.kind === "series" ? (
              <LineSwatch x={x} y={middle} color={l.hasHighlight ? quiet : accent} width={2} />
            ) : (
              <LineSwatch x={x} y={middle} color={quiet} width={1.5} dash="dashed" />
            )}
            <TextLines textLines={entry.text} x={x + LEGEND.swatch + LEGEND.gap} y={l.legendY + (l.legendHeight - entry.text.height) / 2} textColor={theme.colors.body} />
          </g>
        );
      })}
      {l.panels.map((panel, index) => {
        const color = lineColor(panel);
        const zeroY = yAt(panel, l.scale.min > 0 ? l.scale.min : l.scale.max < 0 ? l.scale.max : 0);
        const area = `M${panel.points[0].x} ${zeroY} ${panel.points.map((point) => `L${point.x} ${point.y}`).join(" ")} L${panel.points.at(-1).x} ${zeroY} Z`;
        const last = panel.points.at(-1);
        return (
          <g key={index}>
            <Surface
              x={panel.x}
              y={panel.y}
              width={l.panelWidth}
              height={l.panelHeight}
              fill={panel.highlighted ? accentTint(accent, theme) : theme.colors.surface}
            />
            <TextLines textLines={panel.header.name} x={panel.plotX} y={panel.y + PANEL.pad} textColor={theme.colors.strong} />
            <TextLines textLines={panel.header.value} x={panel.plotX} y={panel.y + PANEL.pad + l.nameHeight + PERIOD.gap} textColor={panel.highlighted || !l.hasHighlight ? theme.colors.strong : theme.colors.body} />
            {l.ticks.map((tick, j) => (
              <Connector
                key={j}
                x1={panel.plotX}
                y1={yAt(panel, tick.value)}
                x2={panel.plotX + l.plotWidth}
                y2={yAt(panel, tick.value)}
                color={l.zero && tick.value === 0 ? theme.colors.line : theme.colors.edge}
                lineWidth={1}
              />
            ))}
            {panel.column === 0 &&
              l.ticks.map((tick, j) => (
                <TextLines
                  key={j}
                  textLines={tick.text}
                  x={panel.x - l.treatment.gap / 2}
                  y={yAt(panel, tick.value) - tick.text.height / 2}
                  anchor="end"
                  textColor={theme.colors.muted}
                />
              ))}
            <path d={area} fill={color} fillOpacity={0.12} />
            {panel.reference &&
              segments(panel.reference).map(([from, to], j) => (
                <Connector key={j} x1={from.x} y1={from.y} x2={to.x} y2={to.y} color={quiet} lineWidth={1.5} dash="dashed" lineOpacity={0.7} />
              ))}
            {segments(panel.points).map(([from, to], j) => (
              <Connector key={j} x1={from.x} y1={from.y} x2={to.x} y2={to.y} color={color} lineWidth={2} cap="round" />
            ))}
            <Marker x={last.x} y={last.y} size={POINT.size} kind="solid" color={color} backdrop={theme.colors.surface} />
            {panel.periods !== undefined && (
              <g>
                {l.periodNumbers.map((number, index) => <TextLines key={index} textLines={number} x={panel.points[index].x} y={panel.periods} anchor="middle" textColor={theme.colors.muted} />)}
                <TextLines textLines={l.periods[0]} x={panel.plotX} y={panel.periods + l.numberHeight + PERIOD.gap} textColor={theme.colors.muted} />
                <TextLines textLines={l.periods[1]} x={panel.plotX + l.plotWidth} y={panel.periods + l.numberHeight + PERIOD.gap} anchor="end" textColor={theme.colors.muted} />
              </g>
            )}
          </g>
        );
      })}
      {l.periodKey.lines.map((line, index) => <g key={index}>
        {line.items.map(({ item, x }, at) => <TextLines key={at} textLines={item.text} x={padding + x} y={l.periodKeyY + line.y} textColor={theme.colors.muted} />)}
      </g>)}
      <TextLines textLines={l.note} x={padding} y={l.noteY} textColor={theme.colors.muted} />
    </g>
  );
}
