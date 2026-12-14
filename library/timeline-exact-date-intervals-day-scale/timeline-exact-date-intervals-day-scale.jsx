import React from "react";
import {
  TitleBlock,
  TextLines,
  Connector,
  wrapTitleBlock,
  wrapLines,
  TYPE_SCALE,
  useTheme,
  itemColors,
  accentTint,
} from "svgdiagram-ai/kit";
const DAYS = Object.freeze({ margin: 18, plot: 600, gap: 24, bar: 22 });
export function layoutDiagram(p, measureText) {
  const day = (s) => Date.parse(s + "T00:00:00.000Z") / 86400000,
    first = day(p.start),
    last = day(p.end),
    span = last - first,
    rows = p.stages.map((s) => ({
      ...s,
      startDay: day(s.start),
      endDay: day(s.end),
      text: wrapTitleBlock(
        { title: s.label, description: s.start + " / " + s.end },
        {
          maxWidth: 182,
          wordCap: 260,
          measureText,
          style: {
            title: TYPE_SCALE.smallStrong,
            description: TYPE_SCALE.small,
            gap: 5,
          },
        },
      ),
    })),
    labelWidth = Math.max(182, ...rows.map((r) => r.text.width)) + DAYS.gap,
    pitch = Math.max(64, ...rows.map((r) => r.text.height + 20)),
    ticks = [
      ...new Set([
        0,
        Math.ceil(span / 4),
        Math.ceil(span / 2),
        Math.ceil((span * 3) / 4),
        span,
      ]),
    ].map((offset) => ({
      offset,
      text: wrapLines(
        new Date((first + offset) * 86400000).toISOString().slice(0, 10),
        { maxWidth: 100, wordCap: 120, style: TYPE_SCALE.small, measureText },
      ),
    })),
    top = DAYS.margin + 30,
    width = DAYS.margin * 2 + labelWidth + DAYS.plot + 52,
    note = wrapLines(p.footnote, {
      maxWidth: width - 36,
      wordCap: width - 36,
      style: TYPE_SCALE.small,
      measureText,
    });
  return {
    rows,
    first,
    span,
    labelWidth,
    pitch,
    ticks,
    top,
    note,
    noteY: top + pitch * rows.length + 24,
    width,
    height: top + pitch * rows.length + 24 + note.height + 18,
  };
}
export function DiagramBody({ layout: l }) {
  const theme = useTheme(),
    colors = itemColors(l.rows.length, {
      colors: "palette",
      palette: theme.colors.palette,
    }),
    x = DAYS.margin + l.labelWidth;
  return (
    <g>
      {l.ticks.map((tick, i) => {
        const at = x + (tick.offset / l.span) * DAYS.plot;
        return (
          <g key={i}>
            <Connector
              x1={at}
              y1={l.top - 8}
              x2={at}
              y2={l.top + l.pitch * l.rows.length}
              color={theme.colors.edge}
            />
            <TextLines
              textLines={tick.text}
              x={at}
              y={DAYS.margin}
              anchor="middle"
              textColor={theme.colors.muted}
            />
          </g>
        );
      })}
      {l.rows.map((r, i) => {
        const y = l.top + i * l.pitch,
          start = x + ((r.startDay - l.first) / l.span) * DAYS.plot,
          end = x + ((r.endDay - l.first) / l.span) * DAYS.plot;
        return (
          <g key={i}>
            <TitleBlock
              titleBlock={r.text}
              x={DAYS.margin}
              y={y + (l.pitch - r.text.height) / 2}
            />
            <rect
              x={start}
              y={y + (l.pitch - DAYS.bar) / 2}
              width={end - start}
              height={DAYS.bar}
              fill={accentTint(colors[i], theme)}
            />
            <Connector
              x1={start}
              y1={y + l.pitch / 2 - DAYS.bar / 2}
              x2={start}
              y2={y + l.pitch / 2 + DAYS.bar / 2}
              color={colors[i]}
              lineWidth={2}
            />
            <Connector
              x1={end}
              y1={y + l.pitch / 2 - DAYS.bar / 2}
              x2={end}
              y2={y + l.pitch / 2 + DAYS.bar / 2}
              color={colors[i]}
              dash="dashed"
            />
          </g>
        );
      })}
      <TextLines
        textLines={l.note}
        x={DAYS.margin}
        y={l.noteY}
        textColor={theme.colors.muted}
      />
    </g>
  );
}
