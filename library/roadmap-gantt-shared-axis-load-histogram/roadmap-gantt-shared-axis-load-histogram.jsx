import React from "react";
import {
  englishLabels,
  Connector, STATUS_TONES, Surface, TextLines, TYPE_SCALE, accentShade, accentTint, amountFormatter, evenCeil, measureLines,
  rampColors, roundCoordinate, seriesColors, sumAmounts, textOn, useTheme, valuePosition, wrapLines,
} from "svgdiagram-ai/kit";

// Inner margin of the frame surface.
const FRAME = Object.freeze({ padding: 20 });
// Task and heading column on the left: its wrap width, the widening allowed for one long word, and its gap to the grid.
const GUTTER = Object.freeze({ maxText: 150, wordCap: 220, gap: 16 });
// Period columns: the narrowest width, and the inset that keeps text and histogram columns off the period lines.
const COLUMN = Object.freeze({ minWidth: 76, inset: 8, maxHeader: 110 });
// Gantt rows: the shortest row, the label's vertical room, the bar height, and the bar's inset from its period lines.
const ROW = Object.freeze({ minHeight: 36, labelInset: 12, barHeight: 24, barInset: 3, barRadius: 5 });
// Histogram: its gap below the Gantt, the plot height, the gap between a column top and its total, and the column inset.
const HISTOGRAM = Object.freeze({ gap: 20, plotHeight: 132, totalGap: 4, columnInset: 14 });
// Over-capacity caption row under the baseline and the tinted band that marks the whole period from header to caption.
const OVER = Object.freeze({ captionGap: 8, bandOutset: 6, bandRadius: 8, bandSide: 2 });
// Capacity line overhang past the last period and the gap to its tag.
const CAPACITY = Object.freeze({ overhang: 6, tagGap: 8 });
// Gap between the plot and the reading note.
const NOTE = Object.freeze({ gap: 14 });
// How far toward the card surface the palest task's shade is mixed in the one-accent ramp.
const RAMP = Object.freeze({ faintest: 0.62 });
const READING = "Equal-width periods. Each amount applies throughout its period; a period's load adds every active task.";

// Every period's share list: the tasks active in it, in task order, with their amount for that period.
export function periodShares(periods, tasks) {
  return periods.map((_, period) => tasks.flatMap((task, index) => {
    const first = periods.indexOf(task.start), last = periods.indexOf(task.end);
    return period >= first && period <= last ? [{ task: index, value: task.values[period - first] }] : [];
  }));
}

function oneLine(measure, value, style) {
  return measureLines([value], { style, measureText: measure });
}

export function layoutGanttLoad(p, measure, localize = englishLabels) {
  const { padding } = FRAME;
  const format = amountFormatter([p.capacity, ...p.tasks.flatMap((task) => task.values)], undefined, localize.language);
  const shares = periodShares(p.periods, p.tasks);
  const periods = shares.map((list) => {
    const values = list.map((share) => share.value);
    const load = values.length ? sumAmounts(values) : 0;
    const excess = sumAmounts([...values, -p.capacity]);
    return { list, load, excess, over: excess > 0 };
  });
  const domain = Math.max(p.capacity, ...periods.map((period) => period.load));
  const gutterText = (value, style) => wrapLines(value, { style, maxWidth: GUTTER.maxText, wordCap: GUTTER.wordCap, measureText: measure });
  const itemHeading = gutterText(p.itemLabel, TYPE_SCALE.smallStrong);
  const valueHeading = gutterText(p.valueLabel, TYPE_SCALE.smallStrong);
  const unit = gutterText(p.unit, TYPE_SCALE.small);
  const labels = p.tasks.map((task) => gutterText(task.label, TYPE_SCALE.bodyStrong));
  const headers = p.periods.map((period) => wrapLines(period, { style: TYPE_SCALE.smallStrong, maxWidth: COLUMN.maxHeader,
    wordCap: COLUMN.maxHeader * 2, measureText: measure }));
  const cells = p.tasks.map((task) => task.values.map((value) => oneLine(measure, format(value), TYPE_SCALE.smallStrong)));
  const totals = periods.map((period) => oneLine(measure, format(period.load), TYPE_SCALE.bodyStrong));
  const excesses = periods.map((period) => period.over ? {
    amount: oneLine(measure, `+${format(period.excess)}`, TYPE_SCALE.bodyStrong),
    label: wrapLines(p.aboveLabel, { style: TYPE_SCALE.small, maxWidth: COLUMN.minWidth - COLUMN.inset * 2,
      wordCap: COLUMN.maxHeader, measureText: measure }),
  } : null);
  const capacityTag = {
    label: wrapLines(p.capacityLabel, { style: TYPE_SCALE.small, maxWidth: 96, wordCap: 140, measureText: measure }),
    value: oneLine(measure, format(p.capacity), TYPE_SCALE.bodyStrong),
  };

  const gutterWidth = Math.ceil(Math.max(itemHeading.width, valueHeading.width, unit.width, ...labels.map((label) => label.width)));
  const columnWidth = evenCeil(Math.max(COLUMN.minWidth,
    ...headers.map((header) => header.width + COLUMN.inset * 2),
    ...cells.flat().map((cell) => cell.width + COLUMN.inset * 2),
    ...totals.map((total) => total.width + COLUMN.inset * 2),
    ...excesses.filter(Boolean).map((excess) => Math.max(excess.amount.width, excess.label.width) + COLUMN.inset * 2)));
  const gridLeft = padding + gutterWidth + GUTTER.gap;
  const gridRight = gridLeft + columnWidth * p.periods.length;
  const tagX = gridRight + CAPACITY.overhang + CAPACITY.tagGap;
  const tagWidth = Math.ceil(Math.max(capacityTag.label.width, capacityTag.value.width));
  const width = evenCeil(tagX + tagWidth + padding);

  const headerTop = padding;
  const headerHeight = Math.max(itemHeading.height, ...headers.map((header) => header.height));
  const ganttTop = headerTop + headerHeight + COLUMN.inset;
  let cursor = ganttTop;
  const rows = p.tasks.map((task, index) => {
    const height = evenCeil(Math.max(ROW.minHeight, labels[index].height + ROW.labelInset));
    const top = cursor;
    cursor += height;
    const first = p.periods.indexOf(task.start), last = p.periods.indexOf(task.end);
    return {
      label: labels[index], top, center: top + height / 2, first, last,
      barLeft: gridLeft + first * columnWidth + ROW.barInset,
      barWidth: (last - first + 1) * columnWidth - ROW.barInset * 2,
      cells: cells[index].map((cell, offset) => ({ block: cell, x: gridLeft + (first + offset + 0.5) * columnWidth })),
    };
  });
  const ganttBottom = cursor;
  const totalHeight = Math.max(...totals.map((total) => total.height));
  const plotTop = ganttBottom + HISTOGRAM.gap + totalHeight + HISTOGRAM.totalGap;
  const plotHeight = Math.max(HISTOGRAM.plotHeight, valueHeading.height + unit.height);
  const baseline = plotTop + plotHeight;
  const level = (amount) => roundCoordinate(baseline - valuePosition(amount, 0, domain) * plotHeight);
  const capacityY = level(p.capacity);
  const anyOver = periods.some((period) => period.over);
  const captionTop = baseline + OVER.captionGap;
  const captionHeight = anyOver ? Math.max(...excesses.filter(Boolean).map((excess) => excess.amount.height + excess.label.height)) : 0;
  const bandBottom = captionTop + captionHeight + OVER.bandOutset;
  const tagHeight = capacityTag.label.height + capacityTag.value.height;
  const tagTop = capacityY - tagHeight / 2;
  const noteTop = Math.max(anyOver ? bandBottom : baseline, tagTop + tagHeight) + NOTE.gap;
  const note = wrapLines(localize(READING), { style: TYPE_SCALE.small, maxWidth: width - padding * 2, measureText: measure });

  const columns = periods.map((period, index) => {
    const left = gridLeft + index * columnWidth;
    let reached = [];
    const segments = [...period.list].reverse().map((share) => {
      const bottom = level(reached.length ? sumAmounts(reached) : 0);
      reached = [...reached, share.value];
      return { task: share.task, top: level(sumAmounts(reached)), bottom };
    });
    const top = level(period.load);
    return {
      ...period, left, center: left + columnWidth / 2, header: headers[index], total: totals[index], excess: excesses[index],
      barLeft: left + HISTOGRAM.columnInset, barWidth: columnWidth - HISTOGRAM.columnInset * 2,
      segments, totalTop: top - HISTOGRAM.totalGap - totals[index].height,
    };
  });
  const capacitySegments = [];
  let capacityStart = gridLeft;
  for (const column of columns) {
    if (capacityY < column.totalTop - HISTOGRAM.totalGap || capacityY > column.totalTop + column.total.height + HISTOGRAM.totalGap) continue;
    const left = column.center - column.total.width / 2 - HISTOGRAM.totalGap;
    if (left > capacityStart) capacitySegments.push([capacityStart, left]);
    capacityStart = column.center + column.total.width / 2 + HISTOGRAM.totalGap;
  }
  if (capacityStart < gridRight + CAPACITY.overhang) capacitySegments.push([capacityStart, gridRight + CAPACITY.overhang]);

  return {
    width, height: evenCeil(noteTop + note.height + padding), padding, gridLeft, gridRight, columnWidth, headerTop, headerHeight,
    itemHeading, valueHeading, unit, ganttTop, ganttBottom, rows, plotTop, baseline, capacityY, captionTop, bandBottom,
    columns, capacitySegments, capacityTag, tagX, tagTop, note, noteTop, taskCount: p.tasks.length,
  };
}

function taskColors(count, options, theme) {
  if (options.colors === "palette") return seriesColors(count, { palette: options.palette || theme.colors.palette, theme });
  return rampColors(options.accent || theme.colors.accent, count, { faintest: RAMP.faintest, theme });
}

export function GanttLoadBody({ layout: l, options = {} }) {
  const theme = useTheme();
  const colors = taskColors(l.taskCount, options, theme);
  const overTint = accentTint(STATUS_TONES.warning, theme);
  const overInk = accentShade(STATUS_TONES.warning, theme);
  const periodLine = (x, key) => <Connector key={key} x1={x} y1={l.ganttTop} x2={x} y2={l.baseline} lineWidth={1} />;
  return <g>
    <Surface x={0} y={0} width={l.width} height={l.height} />
    {l.columns.filter((column) => column.over).map((column) => <Surface key={column.left}
      x={column.left + OVER.bandSide} y={l.headerTop - OVER.bandOutset} width={l.columnWidth - OVER.bandSide * 2}
      height={l.bandBottom - l.headerTop + OVER.bandOutset} radius={OVER.bandRadius} fill={overTint} border={false} lift={false} />)}

    <TextLines textLines={l.itemHeading} x={l.padding} y={l.headerTop + l.headerHeight - l.itemHeading.height} textColor={theme.colors.muted} />
    {l.columns.map((column) => <TextLines key={column.left} textLines={column.header} x={column.center}
      y={l.headerTop + l.headerHeight - column.header.height} anchor="middle" />)}
    {l.columns.map((column) => periodLine(column.left, column.left))}
    {periodLine(l.gridRight, "right")}

    {l.rows.map((row, index) => {
      const fill = colors[index], ink = textOn(fill);
      return <g key={index}>
        <TextLines textLines={row.label} x={l.padding} y={row.center - row.label.height / 2} />
        <Surface x={row.barLeft} y={row.center - ROW.barHeight / 2} width={row.barWidth} height={ROW.barHeight}
          radius={ROW.barRadius} fill={fill} border={false} lift={false} finish="flat" />
        {row.cells.slice(1).map((cell, offset) => <Connector key={offset} x1={cell.x - l.columnWidth / 2} x2={cell.x - l.columnWidth / 2}
          y1={row.center - ROW.barHeight / 2} y2={row.center + ROW.barHeight / 2} lineWidth={1} color={theme.colors.surface} />)}
        {row.cells.map((cell, offset) => <TextLines key={offset} textLines={cell.block} x={cell.x}
          y={row.center - cell.block.height / 2} anchor="middle" textColor={ink} />)}
      </g>;
    })}

    <TextLines textLines={l.valueHeading} x={l.padding} y={l.plotTop} textColor={theme.colors.muted} />
    <TextLines textLines={l.unit} x={l.padding} y={l.plotTop + l.valueHeading.height} textColor={theme.colors.muted} />
    {l.columns.map((column) => <g key={column.left}>
      {column.segments.filter((segment) => segment.bottom > segment.top).map((segment) => <Surface key={segment.task}
        x={column.barLeft} y={segment.top} width={column.barWidth} height={segment.bottom - segment.top} radius={0}
        fill={colors[segment.task]} border={false} lift={false} finish="flat" />)}
      <TextLines textLines={column.total} x={column.center} y={column.totalTop} anchor="middle"
        textColor={column.over ? overInk : theme.colors.strong} />
      {column.excess && <g>
        <TextLines textLines={column.excess.amount} x={column.center} y={l.captionTop} anchor="middle" textColor={overInk} />
        <TextLines textLines={column.excess.label} x={column.center} y={l.captionTop + column.excess.amount.height}
          anchor="middle" textColor={overInk} />
      </g>}
    </g>)}
    <Connector x1={l.gridLeft} y1={l.baseline} x2={l.gridRight} y2={l.baseline} />
    {l.capacitySegments.map(([from, to]) => <Connector key={from} x1={from} y1={l.capacityY} x2={to} y2={l.capacityY}
      lineWidth={1.5} dash="dashed" color={theme.colors.strong} />)}
    <TextLines textLines={l.capacityTag.label} x={l.tagX} y={l.tagTop} textColor={theme.colors.muted} />
    <TextLines textLines={l.capacityTag.value} x={l.tagX} y={l.tagTop + l.capacityTag.label.height} />

    <TextLines textLines={l.note} x={l.padding} y={l.noteTop} textColor={theme.colors.muted} />
  </g>;
}
