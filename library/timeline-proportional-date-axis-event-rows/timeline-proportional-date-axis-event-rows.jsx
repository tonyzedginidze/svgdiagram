import React from "react";
import {
  englishLabels,
  Surface,
  Connector,
  Marker,
  TextLines,
  TitleBlock,
  wrapTitleBlock,
  wrapLines,
  measureLines,
  styleGeometry,
  styleText,
  evenCeil,
  useTheme,
  itemColors,
  valuePosition,
  calendarDay,
} from "svgdiagram-ai/kit";
const DAY_MS = 86400000;
const PLOT = Object.freeze({ length: 380, labelWidth: 200, wordCap: 480 });
export function layoutDateTimeline({ milestones }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options),
    style = styleText(options),
    { padding, gap, textScale } = treatment,
    days = milestones.map((m, i) => calendarDay(m.date, `milestones[${i}].date`)),
    start = Math.min(...days),
    end = Math.max(...days),
    ticks = [...new Set([start, Math.floor(start / 2 + end / 2), end])].map(
      (day) => ({
        day,
        text: measureLines(
          [new Date(day * DAY_MS).toISOString().slice(0, 10)],
          { style: style.description, measureText },
        ),
      }),
    ),
    rows = milestones.map((m, i) => ({
      day: days[i],
      block: wrapTitleBlock(
        { title: m.title, description: m.description },
        {
          style,
          maxWidth: PLOT.labelWidth * textScale,
          wordCap: PLOT.wordCap * textScale,
          measureText,
        },
      ),
      date: measureLines([m.date], { style: style.description, measureText }),
    }));
  const reach = Math.max(...ticks.map((t) => t.text.width)) / 2,
    left =
      padding +
      Math.max(...rows.map((r) => Math.max(r.block.width, r.date.width))) +
      gap +
      reach,
    position = (d) => (start === end ? 0.5 : valuePosition(d, start, end)),
    length = Math.max(
      PLOT.length,
      ...ticks
        .slice(1)
        .map(
          (t, i) =>
            ((ticks[i].text.width + t.text.width) / 2 + gap) /
            (position(t.day) - position(ticks[i].day)),
        ),
    ),
    right = left + length;
  const head = wrapLines(localize("Calendar date; elapsed-day positions"), {
      style: style.title,
      maxWidth: length,
      wordCap: PLOT.wordCap * textScale,
      measureText,
    }),
    tickY = padding + head.height + gap,
    axisY = tickY + Math.max(...ticks.map((t) => t.text.height)) + 8,
    top = axisY + gap;
  let y = top;
  for (const r of rows) {
    r.y = y;
    r.height = r.block.height + 6 + r.date.height;
    r.center = y + r.height / 2;
    r.x = left + position(r.day) * length;
    y += r.height + gap;
  }
  const width = evenCeil(right + reach + padding),
    note = wrapLines(
      localize("Horizontal distances show elapsed calendar days; event rows retain supplied order. Coincident dates align. Markers do not imply durations or time of day."),
      {
        style: style.description,
        maxWidth: width - padding * 2,
        wordCap: PLOT.wordCap * textScale,
        measureText,
      },
    );
  return {
    width,
    height: evenCeil(y + note.height + padding),
    treatment,
    left,
    right,
    head,
    tickY,
    axisY,
    top,
    bottom: y - gap,
    rows,
    ticks: ticks.map((t) => ({ ...t, x: left + position(t.day) * length })),
    note,
    noteY: y,
  };
}
export function DateTimelineBody({ layout: l, options }) {
  const theme = useTheme(),
    colors = itemColors(l.rows.length, {
      ...options,
      accent: options.accent ?? theme.colors.accent,
    });
  return (
    <g>
      <Surface
        x={0}
        y={0}
        width={l.width}
        height={l.height}
        fill={theme.colors.soft}
        border={false}
        finish="flat"
      />
      <TextLines textLines={l.head} x={l.left} y={l.treatment.padding} />
      <Connector
        x1={l.left}
        y1={l.axisY}
        x2={l.right}
        y2={l.axisY}
        head={false}
      />
      {l.ticks.map((t, i) => (
        <g key={i}>
          <TextLines
            textLines={t.text}
            x={t.x}
            y={l.tickY}
            anchor="middle"
            textColor={theme.colors.muted}
          />
          <Connector
            x1={t.x}
            y1={l.axisY}
            x2={t.x}
            y2={l.bottom}
            head={false}
            color={theme.colors.edge}
            lineWidth={1}
          />
        </g>
      ))}
      {l.rows.map((r, i) => (
        <g key={i}>
          <TitleBlockForDate
            block={r.block}
            date={r.date}
            x={l.treatment.padding}
            y={r.y}
          />
          <Marker
            x={r.x}
            y={r.center}
            size="sm"
            color={colors[i]}
            backdrop={theme.colors.soft}
          />
        </g>
      ))}
      <TextLines
        textLines={l.note}
        x={l.treatment.padding}
        y={l.noteY}
        textColor={theme.colors.muted}
      />
    </g>
  );
}
function TitleBlockForDate({ block, date, x, y }) {
  const theme = useTheme();
  return (
    <g>
      <TitleBlock titleBlock={block} x={x} y={y} />
      <TextLines
        textLines={date}
        x={x}
        y={y + block.height + 6}
        textColor={theme.colors.muted}
      />
    </g>
  );
}
