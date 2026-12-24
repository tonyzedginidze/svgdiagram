import React from "react";
import {
  englishLabels,
  Connector, Pill, Surface, TextLines, TYPE_SCALE, accentTint, amountFormatter, evenCeil, measureLines, measurePill,
  rampColors, roundCoordinate, seriesColors, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Inner margin of the frame surface.
const FRAME = Object.freeze({ padding: 20 });
// Task column on the left: its wrap width, the widening for one long word, a task's indent under its phase, and its gap to the grid.
const GUTTER = Object.freeze({ maxText: 170, wordCap: 240, indent: 12, gap: 16 });
// Period columns: the narrowest width and the widest header wrap.
const COLUMN = Object.freeze({ minWidth: 56, inset: 6, maxHeader: 90 });
// Task rows: the shortest row, the label's vertical room, the bar height, its inset from the period lines and its radius.
const ROW = Object.freeze({ minHeight: 30, labelInset: 10, barHeight: 16, barInset: 3, barRadius: 4 });
// Phase rows: the row height, the summary bar's thickness, how far its end caps drop, and the gap above each later phase.
const PHASE = Object.freeze({ minHeight: 30, barHeight: 6, cap: 7, gap: 8 });
// Percent column right of the grid.
const VALUE = Object.freeze({ gap: 14 });
// The highlighted period: the gap between its pill and the headers, and its band's reach past the rows.
const HIGHLIGHT = Object.freeze({ pillGap: 6, outset: 4, radius: 6 });
const NOTE = Object.freeze({ gap: 14 });
// How far toward the card surface the first phase's shade is mixed in the one-accent ramp.
const RAMP = Object.freeze({ faintest: 0.5 });
const READING = "Equal-width periods, start and end inclusive. A task bar is filled to its percent complete; a phase bar spans its tasks.";

// Consecutive tasks naming one group form a phase, in task order.
export function taskPhases(tasks) {
  return tasks.reduce((phases, task) => {
    if (phases.at(-1)?.name === task.group) phases.at(-1).tasks.push(task);
    else phases.push({ name: task.group, tasks: [task] });
    return phases;
  }, []);
}

export function layoutGanttPhases(p, measure, localize = englishLabels) {
  const { padding } = FRAME;
  const format = amountFormatter(p.tasks.map((task) => task.value), { suffix: "%" }, localize.language);
  const phases = taskPhases(p.tasks);
  const wrap = (value, style, maxWidth = GUTTER.maxText) => wrapLines(value, { style, maxWidth, wordCap: GUTTER.wordCap, measureText: measure });
  const itemHeading = wrap(p.itemLabel, TYPE_SCALE.smallStrong);
  const valueHeading = measureLines([p.valueLabel], { style: TYPE_SCALE.smallStrong, measureText: measure });
  const headers = p.periods.map((period) => wrapLines(period, { style: TYPE_SCALE.smallStrong, maxWidth: COLUMN.maxHeader, wordCap: COLUMN.maxHeader * 2, measureText: measure }));
  const measured = phases.map((phase) => ({
    name: wrap(phase.name, TYPE_SCALE.title),
    tasks: phase.tasks.map((task) => ({
      task,
      label: wrap(task.label, TYPE_SCALE.body, GUTTER.maxText - GUTTER.indent),
      value: measureLines([format(task.value)], { style: TYPE_SCALE.smallStrong, measureText: measure }),
    })),
  }));
  const gutterWidth = Math.ceil(Math.max(itemHeading.width, ...measured.flatMap((phase) => [phase.name.width, ...phase.tasks.map((row) => row.label.width + GUTTER.indent)])));
  const columnWidth = evenCeil(Math.max(COLUMN.minWidth, ...headers.map((header) => header.width + COLUMN.inset * 2)));
  const gridLeft = padding + gutterWidth + GUTTER.gap;
  const gridRight = gridLeft + columnWidth * p.periods.length;
  const valueX = gridRight + VALUE.gap;
  const valueWidth = Math.ceil(Math.max(valueHeading.width, ...measured.flatMap((phase) => phase.tasks.map((row) => row.value.width))));
  const width = evenCeil(valueX + valueWidth + padding);

  const pill = p.highlight ? measurePill(p.highlight.label, { size: "sm", measureText: measure }) : null;
  const headerTop = padding + (pill ? pill.height + HIGHLIGHT.pillGap : 0);
  const headerHeight = Math.max(itemHeading.height, valueHeading.height, ...headers.map((header) => header.height));
  const rowsTop = headerTop + headerHeight + COLUMN.inset;
  const span = (start, end) => {
    const first = p.periods.indexOf(start), last = p.periods.indexOf(end);
    return { left: gridLeft + first * columnWidth + ROW.barInset, width: (last - first + 1) * columnWidth - ROW.barInset * 2, first, last };
  };
  let cursor = rowsTop;
  const groups = measured.map((phase, index) => {
    if (index) cursor += PHASE.gap;
    const height = evenCeil(Math.max(PHASE.minHeight, phase.name.height + ROW.labelInset));
    const spans = phase.tasks.map((row) => span(row.task.start, row.task.end));
    const first = Math.min(...spans.map((bar) => bar.first)), last = Math.max(...spans.map((bar) => bar.last));
    const summary = { name: phase.name, center: cursor + height / 2, ...span(p.periods[first], p.periods[last]) };
    cursor += height;
    const rows = phase.tasks.map((row, i) => {
      const rowHeight = evenCeil(Math.max(ROW.minHeight, row.label.height + ROW.labelInset));
      const placed = { ...row, center: cursor + rowHeight / 2, bar: spans[i], done: roundCoordinate(spans[i].width * row.task.value / 100) };
      cursor += rowHeight;
      return placed;
    });
    return { summary, rows };
  });
  const rowsBottom = cursor;
  const highlight = p.highlight ? { pill, left: gridLeft + p.periods.indexOf(p.highlight.position) * columnWidth } : null;
  const note = wrapLines(localize(READING), { style: TYPE_SCALE.small, maxWidth: width - padding * 2, measureText: measure });
  const noteTop = rowsBottom + NOTE.gap;
  return {
    width, height: evenCeil(noteTop + note.height + padding), padding, gridLeft, gridRight, columnWidth, headerTop, headerHeight,
    rowsTop, rowsBottom, itemHeading, valueHeading, valueX, headers, groups, highlight, note, noteTop,
  };
}

function phaseColors(count, options, theme) {
  if (options.colors === "palette") return seriesColors(count, { palette: options.palette || theme.colors.palette, theme });
  return rampColors(options.accent || theme.colors.accent, count, { faintest: RAMP.faintest, theme });
}

export function GanttPhasesBody({ layout: l, options = {} }) {
  const theme = useTheme();
  const colors = phaseColors(l.groups.length, options, theme);
  const accent = options.accent || theme.colors.accent;
  return <g>
    <Surface x={0} y={0} width={l.width} height={l.height} />
    {l.highlight && <g>
      <Surface x={l.highlight.left} y={l.headerTop - HIGHLIGHT.outset} width={l.columnWidth} height={l.rowsBottom - l.headerTop + HIGHLIGHT.outset * 2}
        radius={HIGHLIGHT.radius} fill={accentTint(accent, theme)} border={false} lift={false} />
      <Pill pill={l.highlight.pill} x={roundCoordinate(l.highlight.left + l.columnWidth / 2 - l.highlight.pill.width / 2)} y={l.padding} color={accent} variant="solid" />
    </g>}
    <TextLines textLines={l.itemHeading} x={l.padding} y={l.headerTop + l.headerHeight - l.itemHeading.height} textColor={theme.colors.muted} />
    <TextLines textLines={l.valueHeading} x={l.valueX} y={l.headerTop + l.headerHeight - l.valueHeading.height} textColor={theme.colors.muted} />
    {l.headers.map((header, i) => <TextLines key={i} textLines={header} x={l.gridLeft + (i + 0.5) * l.columnWidth}
      y={l.headerTop + l.headerHeight - header.height} anchor="middle" />)}
    {Array.from({ length: l.headers.length + 1 }, (_, i) => <Connector key={i} x1={l.gridLeft + i * l.columnWidth} y1={l.rowsTop}
      x2={l.gridLeft + i * l.columnWidth} y2={l.rowsBottom} lineWidth={1} />)}
    {l.groups.map(({ summary, rows }, g) => {
      const color = colors[g];
      const barTop = summary.center - PHASE.barHeight / 2;
      return <g key={g}>
        <TextLines textLines={summary.name} x={l.padding} y={summary.center - summary.name.height / 2} textColor={theme.colors.strong} />
        <path d={`M${summary.left} ${barTop} H${summary.left + summary.width} V${barTop + PHASE.barHeight + PHASE.cap} L${summary.left + summary.width - PHASE.cap} ${barTop + PHASE.barHeight} H${summary.left + PHASE.cap} L${summary.left} ${barTop + PHASE.barHeight + PHASE.cap} Z`} fill={theme.colors.strong} />
        {rows.map((row, i) => <g key={i}>
          <TextLines textLines={row.label} x={l.padding + GUTTER.indent} y={row.center - row.label.height / 2} />
          <Surface x={row.bar.left} y={row.center - ROW.barHeight / 2} width={row.bar.width} height={ROW.barHeight} radius={ROW.barRadius}
            fill={accentTint(color, theme)} border={false} lift={false} finish="flat" />
          {row.done > 0 && <Surface x={row.bar.left} y={row.center - ROW.barHeight / 2} width={row.done} height={ROW.barHeight}
            radius={Math.min(ROW.barRadius, row.done / 2)} fill={color} border={false} lift={false} finish="flat" />}
          <TextLines textLines={row.value} x={l.valueX} y={row.center - row.value.height / 2}
            textColor={row.task.value > 0 ? theme.colors.strong : theme.colors.muted} />
        </g>)}
      </g>;
    })}
    <TextLines textLines={l.note} x={l.padding} y={l.noteTop} textColor={theme.colors.muted} />
  </g>;
}
